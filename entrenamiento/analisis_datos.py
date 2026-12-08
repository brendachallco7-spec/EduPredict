import pandas as pd

# ==========================================
# EDUPREDICT - ANALISIS DEL CONJUNTO DE DATOS
# Fase 1: Comprension del negocio y los datos
# ==========================================

# 1. Cargar el conjunto de datos
df = pd.read_csv("student-mat.csv", sep=";")

print("=" * 55)
print("             ANALISIS DE DATOS - EDUPREDICT")
print("=" * 55)

# 2. Informacion general
print("\n1. DIMENSIONES DEL CONJUNTO DE DATOS")
print(f"Cantidad de estudiantes: {df.shape[0]}")
print(f"Cantidad de variables: {df.shape[1]}")

# 3. Revision de valores faltantes
print("\n2. VALORES FALTANTES")
print(df.isnull().sum().sum())

# 4. Revision de registros duplicados
print("\n3. REGISTROS DUPLICADOS")
print(df.duplicated().sum())

# 5. Estadisticas de la nota final
print("\n4. ESTADISTICAS DE LA NOTA FINAL (G3)")
print(df["G3"].describe())

# 6. Crear categorias de rendimiento
def clasificar_rendimiento(nota):
    if nota <= 9:
        return "Bajo"
    elif nota <= 13:
        return "Medio"
    else:
        return "Alto"

df["rendimiento"] = df["G3"].apply(clasificar_rendimiento)

# 7. Distribucion de las categorias
print("\n5. DISTRIBUCION DEL RENDIMIENTO")
print(df["rendimiento"].value_counts())
print("\nPORCENTAJES:")
print((df["rendimiento"].value_counts(normalize=True) * 100).round(2))

# 8. Variables seleccionadas para el modelo
variables_entrada = [
    "age", "Medu", "Fedu", "traveltime", "studytime",
    "failures", "schoolsup", "famsup", "paid",
    "activities", "higher", "internet", "absences",
    "G1", "G2"
]

print("\n6. VARIABLES SELECCIONADAS PARA LA PREDICCION")
for variable in variables_entrada:
    print("-", variable)

print("\nVARIABLE OBJETIVO: rendimiento (derivada de G3)")

print("\nANALISIS FINALIZADO CORRECTAMENTE")
