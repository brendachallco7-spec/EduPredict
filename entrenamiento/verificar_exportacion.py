import json
import joblib
import numpy as np
import pandas as pd

from sklearn.model_selection import train_test_split

# ==========================================
# EDUPREDICT - VERIFICACION DE EXPORTACION
# ==========================================

BASE = __import__("pathlib").Path(__file__).resolve().parent.parent

# Cargar el modelo original
modelo = joblib.load(
    BASE / "resultados" / "modelo_edupredict.joblib"
)

# Cargar el modelo exportado
with open(
    BASE / "modelo_web" / "modelo_edupredict.json",
    "r",
    encoding="utf-8"
) as archivo:
    exportado = json.load(archivo)

# Recuperar los mismos datos utilizados en el entrenamiento
df = pd.read_csv(BASE / "student-mat.csv", sep=";")

def clasificar_rendimiento(nota):
    if nota <= 9:
        return "Bajo"
    elif nota <= 13:
        return "Medio"
    return "Alto"

df["rendimiento"] = df["G3"].apply(clasificar_rendimiento)

variables = exportado["variables_entrada"]

X = df[variables]
y = df["rendimiento"]

# Reproducir exactamente la división original
X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.20,
    random_state=42,
    stratify=y
)

# Transformar los datos con el preprocesador original
X_transformado = (
    modelo.named_steps["preparacion"]
    .transform(X_test)
)

X_transformado = np.asarray(X_transformado)

# Recorrer un árbol exportado
def predecir_arbol(arbol, muestra):

    izquierda = arbol["hijos_izquierda"]
    derecha = arbol["hijos_derecha"]
    caracteristica = arbol["caracteristica"]
    umbral = arbol["umbral"]
    valores = arbol["valores"]

    nodo = 0

    while izquierda[nodo] != -1:

        indice = caracteristica[nodo]

        if muestra[indice] <= umbral[nodo]:
            nodo = izquierda[nodo]
        else:
            nodo = derecha[nodo]

    return np.array(valores[nodo], dtype=float)


# Calcular probabilidades con los 300 árboles exportados
probabilidades_exportadas = []

for muestra in X_transformado:

    suma = np.zeros(len(exportado["clases"]))

    for arbol in exportado["arboles"]:
        suma += predecir_arbol(arbol, muestra)

    probabilidades_exportadas.append(
        suma / len(exportado["arboles"])
    )

probabilidades_exportadas = np.array(
    probabilidades_exportadas
)

# Obtener probabilidades del modelo original
probabilidades_originales = modelo.predict_proba(X_test)

# Comparar resultados
diferencia_maxima = np.max(
    np.abs(
        probabilidades_originales -
        probabilidades_exportadas
    )
)

clases = exportado["clases"]

predicciones_originales = modelo.predict(X_test)

predicciones_exportadas = [
    clases[indice]
    for indice in np.argmax(
        probabilidades_exportadas,
        axis=1
    )
]

coincidencias = sum(
    original == exportada
    for original, exportada in zip(
        predicciones_originales,
        predicciones_exportadas
    )
)

print("=" * 55)
print("     VERIFICACION DEL MODELO WEB - EDUPREDICT")
print("=" * 55)

print("Estudiantes de prueba:", len(X_test))
print("Arboles utilizados:", len(exportado["arboles"]))

print(
    "Diferencia maxima entre probabilidades:",
    f"{diferencia_maxima:.12f}"
)

print(
    "Predicciones coincidentes:",
    f"{coincidencias}/{len(X_test)}"
)

if np.allclose(
    probabilidades_originales,
    probabilidades_exportadas,
    rtol=1e-10,
    atol=1e-12
) and coincidencias == len(X_test):

    print("\nRESULTADO: VERIFICACION EXITOSA")
    print("La exportacion reproduce el modelo original.")

else:
    print("\nRESULTADO: EXISTEN DIFERENCIAS")
    print("Debemos revisar la exportacion antes de continuar.")