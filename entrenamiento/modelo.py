import pandas as pd
import joblib

from sklearn.model_selection import train_test_split
from sklearn.preprocessing import OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    f1_score,
    classification_report,
    confusion_matrix
)

# ==========================================
# EDUPREDICT - ENTRENAMIENTO DEL MODELO
# Fase 3: Modelado
# ==========================================

# 1. Cargar los datos
df = pd.read_csv("student-mat.csv", sep=";")

# 2. Crear las categorias de rendimiento
def clasificar_rendimiento(nota):
    if nota <= 9:
        return "Bajo"
    elif nota <= 13:
        return "Medio"
    else:
        return "Alto"

df["rendimiento"] = df["G3"].apply(clasificar_rendimiento)

# 3. Seleccionar las variables
variables_entrada = [
    "age", "Medu", "Fedu", "traveltime", "studytime",
    "failures", "schoolsup", "famsup", "paid",
    "activities", "higher", "internet", "absences",
    "G1", "G2"
]

X = df[variables_entrada]
y = df["rendimiento"]

# 4. Identificar variables categoricas y numericas
variables_categoricas = X.select_dtypes(
    include=["object"]
).columns.tolist()

variables_numericas = X.select_dtypes(
    include=["int64", "float64"]
).columns.tolist()

# 5. Crear el preprocesador
preprocesador = ColumnTransformer(
    transformers=[
        (
            "categoricas",
            OneHotEncoder(handle_unknown="ignore"),
            variables_categoricas
        ),
        (
            "numericas",
            "passthrough",
            variables_numericas
        )
    ]
)

# 6. Dividir los datos
X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.20,
    random_state=42,
    stratify=y
)

# 7. Crear el modelo Random Forest
modelo = Pipeline(
    steps=[
        ("preparacion", preprocesador),
        (
            "clasificador",
            RandomForestClassifier(
                n_estimators=300,
                random_state=42,
                class_weight="balanced",
                n_jobs=-1
            )
        )
    ]
)

# 8. Entrenar el modelo
modelo.fit(X_train, y_train)

# 9. Realizar predicciones
predicciones = modelo.predict(X_test)

# 10. Evaluar el modelo
exactitud = accuracy_score(y_test, predicciones)
f1_macro = f1_score(
    y_test,
    predicciones,
    average="macro"
)

print("=" * 55)
print("          RESULTADOS DEL MODELO - EDUPREDICT")
print("=" * 55)

print("\n1. CONFIGURACION")
print("Algoritmo: Random Forest Classifier")
print("Cantidad de arboles: 300")
print("Semilla aleatoria: 42")
print("Datos de entrenamiento:", len(X_train))
print("Datos de prueba:", len(X_test))

print("\n2. METRICAS DE EVALUACION")
print(f"Exactitud (Accuracy): {exactitud:.4f}")
print(f"F1 Macro: {f1_macro:.4f}")

print("\n3. INFORME DE CLASIFICACION")
print(
    classification_report(
        y_test,
        predicciones,
        labels=["Bajo", "Medio", "Alto"],
        zero_division=0
    )
)

print("\n4. MATRIZ DE CONFUSION")
print("Orden de categorias: Bajo, Medio, Alto")
print(
    confusion_matrix(
        y_test,
        predicciones,
        labels=["Bajo", "Medio", "Alto"]
    )
)

# 11. Guardar el modelo entrenado
joblib.dump(modelo, "resultados/modelo_edupredict.joblib")

print("\n5. MODELO GUARDADO")
print("Archivo: resultados/modelo_edupredict.joblib")

print("\nENTRENAMIENTO Y EVALUACION FINALIZADOS")
