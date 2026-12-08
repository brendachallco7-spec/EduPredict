import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import OneHotEncoder
from sklearn.compose import ColumnTransformer

# ==========================================
# EDUPREDICT - PREPARACION DE DATOS
# Fase 2: Preparacion de los datos
# ==========================================

# 1. Cargar el conjunto de datos
df = pd.read_csv("student-mat.csv", sep=";")

# 2. Crear la variable objetivo
def clasificar_rendimiento(nota):
    if nota <= 9:
        return "Bajo"
    elif nota <= 13:
        return "Medio"
    else:
        return "Alto"

df["rendimiento"] = df["G3"].apply(clasificar_rendimiento)

# 3. Seleccionar las variables de entrada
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

# 5. Crear el transformador de datos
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

# 6. Dividir los datos en entrenamiento y prueba
X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.20,
    random_state=42,
    stratify=y
)

# 7. Ajustar el preprocesador solo con los datos de entrenamiento
X_train_preparado = preprocesador.fit_transform(X_train)

# Transformar los datos de prueba sin volver a entrenar el preprocesador
X_test_preparado = preprocesador.transform(X_test)

# 8. Mostrar resultados
print("=" * 55)
print("       PREPARACION DE DATOS - EDUPREDICT")
print("=" * 55)

print("\n1. VARIABLES DE ENTRADA")
print("Cantidad:", len(variables_entrada))
print(variables_entrada)

print("\n2. VARIABLES CATEGORICAS")
print(variables_categoricas)

print("\n3. VARIABLES NUMERICAS")
print(variables_numericas)

print("\n4. DIVISION DE LOS DATOS")
print("Entrenamiento:", X_train.shape[0], "estudiantes")
print("Prueba:", X_test.shape[0], "estudiantes")

print("\n5. DIMENSIONES DESPUES DE LA CODIFICACION")
print("Entrenamiento:", X_train_preparado.shape)
print("Prueba:", X_test_preparado.shape)

print("\n6. DISTRIBUCION DEL OBJETIVO EN ENTRENAMIENTO")
print(y_train.value_counts())

print("\n7. DISTRIBUCION DEL OBJETIVO EN PRUEBA")
print(y_test.value_counts())

print("\n8. COMPROBACIONES")
print("Valores faltantes en entradas:", X.isnull().sum().sum())
print("G3 incluida entre las entradas:", "G3" in X.columns)
print("Variable objetivo:", y.name)

print("\nPREPARACION FINALIZADA CORRECTAMENTE")
