import pandas as pd

from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.preprocessing import OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.ensemble import RandomForestClassifier

# ==========================================
# EDUPREDICT - VALIDACION CRUZADA
# Evaluacion de estabilidad del modelo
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

# Reservamos el mismo 20% de prueba utilizado anteriormente.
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

# Validacion cruzada estratificada de 5 particiones.
validacion = StratifiedKFold(
    n_splits=5,
    shuffle=True,
    random_state=42
)

resultados = cross_val_score(
    modelo,
    X_train,
    y_train,
    cv=validacion,
    scoring="f1_macro",
    n_jobs=-1
)

print("=" * 55)
print("       VALIDACION CRUZADA - EDUPREDICT")
print("=" * 55)

for i, resultado in enumerate(resultados, start=1):
    print(f"Particion {i}: F1 Macro = {resultado:.4f} ({resultado * 100:.2f}%)")

print("\nRESULTADO GENERAL")
print(f"F1 Macro promedio: {resultados.mean():.4f} ({resultados.mean() * 100:.2f}%)")
print(f"Desviacion estandar: {resultados.std():.4f}")

print("\nVALIDACION CRUZADA FINALIZADA")
