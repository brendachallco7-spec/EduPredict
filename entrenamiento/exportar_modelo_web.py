import json
import joblib
from pathlib import Path

# ==========================================
# EDUPREDICT - EXPORTACION PARA LA WEB
# ==========================================

# Rutas del proyecto
BASE_DIR = Path(__file__).resolve().parent.parent

RUTA_MODELO = BASE_DIR / "resultados" / "modelo_edupredict.joblib"
RUTA_SALIDA = BASE_DIR / "modelo_web" / "modelo_edupredict.json"

# Cargar el modelo entrenado
modelo = joblib.load(RUTA_MODELO)

# Obtener los componentes del Pipeline
preprocesador = modelo.named_steps["preparacion"]
codificador = preprocesador.named_transformers_["categoricas"]
clasificador = modelo.named_steps["clasificador"]

# Obtener información de las variables
variables_entrada = modelo.feature_names_in_.tolist()

variables_categoricas = codificador.feature_names_in_.tolist()

variables_numericas = [
    variable
    for variable in variables_entrada
    if variable not in variables_categoricas
]

# Obtener el orden exacto de las características transformadas
caracteristicas_transformadas = (
    preprocesador.get_feature_names_out().tolist()
)

# Obtener las categorías de cada variable categórica
categorias = {
    variable: valores.tolist()
    for variable, valores in zip(
        variables_categoricas,
        codificador.categories_
    )
}

# Exportar los 300 árboles
arboles_exportados = []

for indice, arbol in enumerate(clasificador.estimators_):

    estructura = arbol.tree_

    datos_arbol = {
        "hijos_izquierda": estructura.children_left.tolist(),
        "hijos_derecha": estructura.children_right.tolist(),
        "caracteristica": estructura.feature.tolist(),
        "umbral": estructura.threshold.tolist(),
        "valores": estructura.value[:, 0, :].tolist()
    }

    arboles_exportados.append(datos_arbol)

# Crear el contenido del archivo JSON
datos_exportacion = {
    "proyecto": "EduPredict",
    "version_formato": 1,
    "algoritmo": "RandomForestClassifier",
    "version_sklearn": "1.7.2",
    "cantidad_arboles": len(arboles_exportados),
    "variables_entrada": variables_entrada,
    "variables_categoricas": variables_categoricas,
    "variables_numericas": variables_numericas,
    "categorias": categorias,
    "caracteristicas_transformadas": caracteristicas_transformadas,
    "clases": clasificador.classes_.tolist(),
    "arboles": arboles_exportados
}

# Crear la carpeta de destino si no existe
RUTA_SALIDA.parent.mkdir(parents=True, exist_ok=True)

# Guardar el modelo en formato JSON
with open(RUTA_SALIDA, "w", encoding="utf-8") as archivo:
    json.dump(
        datos_exportacion,
        archivo,
        ensure_ascii=False,
        separators=(",", ":")
    )

# Mostrar información de la exportación
print("=" * 55)
print("       EDUPREDICT - EXPORTACION WEB")
print("=" * 55)

print("Algoritmo:", datos_exportacion["algoritmo"])
print("Version Scikit-learn:", datos_exportacion["version_sklearn"])
print("Variables de entrada:", len(variables_entrada))
print("Caracteristicas transformadas:", len(caracteristicas_transformadas))
print("Cantidad de arboles:", len(arboles_exportados))
print("Clases:", clasificador.classes_.tolist())
print("Archivo generado:", RUTA_SALIDA)

print("\nEXPORTACION FINALIZADA CORRECTAMENTE")