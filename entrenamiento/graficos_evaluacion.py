import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

from sklearn.model_selection import train_test_split
from sklearn.preprocessing import OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import confusion_matrix, classification_report

# ==========================================
# EDUPREDICT - GRAFICOS DE EVALUACION
# Fase 4: Evaluacion del modelo
# ==========================================

df = pd.read_csv("student-mat.csv", sep=";")

def clasificar_rendimiento(nota):
    if nota <= 9:
        return "Bajo"
    elif nota <= 13:
        return "Medio"
    else:
        return "Alto"

df["rendimiento"] = df["G3"].apply(clasificar_rendimiento)

variables_entrada = [
    "age", "Medu", "Fedu", "traveltime", "studytime",
    "failures", "schoolsup", "famsup", "paid",
    "activities", "higher", "internet", "absences",
    "G1", "G2"
]

X = df[variables_entrada]
y = df["rendimiento"]

variables_categoricas = X.select_dtypes(include=["object"]).columns.tolist()
variables_numericas = X.select_dtypes(include=["int64", "float64"]).columns.tolist()

preprocesador = ColumnTransformer(
    transformers=[
        ("categoricas", OneHotEncoder(handle_unknown="ignore"), variables_categoricas),
        ("numericas", "passthrough", variables_numericas)
    ]
)

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.20, random_state=42, stratify=y
)

modelo = Pipeline(
    steps=[
        ("preparacion", preprocesador),
        ("clasificador", RandomForestClassifier(
            n_estimators=300,
            random_state=42,
            class_weight="balanced",
            n_jobs=-1
        ))
    ]
)

modelo.fit(X_train, y_train)
predicciones = modelo.predict(X_test)

# Orden de las categorias
etiquetas = ["Bajo", "Medio", "Alto"]

# ==========================================
# 1. MATRIZ DE CONFUSION
# ==========================================

matriz = confusion_matrix(
    y_test,
    predicciones,
    labels=etiquetas
)

plt.figure(figsize=(8, 6))

sns.heatmap(
    matriz,
    annot=True,
    fmt="d",
    cmap="Purples",
    xticklabels=etiquetas,
    yticklabels=etiquetas
)

plt.title("Matriz de confusion - EduPredict")
plt.xlabel("Rendimiento predicho")
plt.ylabel("Rendimiento real")
plt.tight_layout()

plt.savefig("resultados/matriz_confusion.png", dpi=300)
plt.show()

# ==========================================
# 2. GRAFICO DE METRICAS
# ==========================================

informe = classification_report(
    y_test,
    predicciones,
    labels=etiquetas,
    output_dict=True
)

metricas = pd.DataFrame(informe).T
metricas = metricas.loc[etiquetas, ["precision", "recall", "f1-score"]]

metricas.plot(
    kind="bar",
    figsize=(9, 6),
    ylim=(0, 1),
    rot=0
)

plt.title("Metricas por categoria - EduPredict")
plt.xlabel("Categoria de rendimiento")
plt.ylabel("Valor de la metrica")
plt.legend(["Precision", "Recall", "F1-Score"])
plt.grid(axis="y", alpha=0.3)
plt.tight_layout()

plt.savefig("resultados/metricas_categorias.png", dpi=300)
plt.show()

print("\nGRAFICOS GENERADOS CORRECTAMENTE")
print("1. resultados/matriz_confusion.png")
print("2. resultados/metricas_categorias.png")
