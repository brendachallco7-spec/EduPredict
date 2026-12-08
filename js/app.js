/* ========================================
   EDUPREDICT - FUNCIONALIDADES
======================================== */

document.addEventListener("DOMContentLoaded", async () => {

    console.log("EduPredict se ha cargado correctamente.");

    // ========================================
    // 1. NAVEGACION SUAVE
    // ========================================

    const enlaces = document.querySelectorAll(
        '.nav-links a, .logo, .hero-actions a'
    );

    enlaces.forEach((enlace) => {

        enlace.addEventListener("click", (evento) => {

            const destino = enlace.getAttribute("href");

            if (destino && destino.startsWith("#")) {

                const seccion = document.querySelector(destino);

                if (seccion) {

                    evento.preventDefault();

                    seccion.scrollIntoView({
                        behavior: "smooth",
                        block: "start"
                    });
                }
            }
        });
    });

    // ========================================
    // 2. ELEMENTOS DEL FORMULARIO
    // ========================================

    const formulario = document.getElementById("form-prediccion");

    const resultado = document.getElementById(
        "resultado-prediccion"
    );

    if (!formulario || !resultado) {

        console.warn(
            "No se encontro el formulario de prediccion."
        );

        return;
    }

    const botonAnalizar = formulario.querySelector(
        'button[type="submit"]'
    );

    // ========================================
    // 3. CARGAR EL MODELO EXPORTADO
    // ========================================

    let modeloWeb = null;

    try {

        const respuesta = await fetch(
            "modelo_web/modelo_edupredict.json"
        );

        if (!respuesta.ok) {

            throw new Error(
                `Error HTTP: ${respuesta.status}`
            );
        }

        modeloWeb = await respuesta.json();

        console.log(
            "Modelo EduPredict cargado correctamente."
        );

        console.log(
            "Arboles:",
            modeloWeb.arboles.length
        );

        console.log(
            "Variables:",
            modeloWeb.variables_entrada.length
        );

        botonAnalizar.disabled = false;

        botonAnalizar.textContent = "Analizar rendimiento";

    } catch (error) {

        console.error(
            "No se pudo cargar el modelo:",
            error
        );

        botonAnalizar.disabled = true;

        botonAnalizar.textContent = "Modelo no disponible";

        mostrarMensaje(
            "No se pudo cargar el modelo de EduPredict. Comprueba que el archivo JSON este disponible."
        );
    }

    // ========================================
    // 4. TRANSFORMAR LAS VARIABLES
    // ========================================

    function transformarDatos(datos) {

        const caracteristicas = [];

        // Transformar variables categoricas
        // mediante OneHotEncoder

        modeloWeb.variables_categoricas.forEach((variable) => {

            const categorias = modeloWeb.categorias[variable];

            categorias.forEach((categoria) => {

                caracteristicas.push(
                    datos[variable] === categoria ? 1 : 0
                );

            });
        });

        // Agregar variables numericas
        // en su orden original

        modeloWeb.variables_numericas.forEach((variable) => {

            caracteristicas.push(
                Number(datos[variable])
            );

        });

        return caracteristicas;
    }

    // ========================================
    // 5. PREDICCION DE UN ARBOL
    // ========================================

    function predecirArbol(arbol, muestra) {

        const izquierda = arbol.hijos_izquierda;
        const derecha = arbol.hijos_derecha;
        const caracteristica = arbol.caracteristica;
        const umbral = arbol.umbral;
        const valores = arbol.valores;

        let nodo = 0;

        // Recorrer el arbol hasta llegar a una hoja

        while (izquierda[nodo] !== -1) {

            const indice = caracteristica[nodo];

            if (muestra[indice] <= umbral[nodo]) {

                nodo = izquierda[nodo];

            } else {

                nodo = derecha[nodo];
            }
        }

        return valores[nodo];
    }

    // ========================================
    // 6. PREDICCION DEL RANDOM FOREST
    // ========================================

    function predecirRendimiento(datos) {

        const muestra = transformarDatos(datos);

        const clases = modeloWeb.clases;

        const probabilidades = new Array(
            clases.length
        ).fill(0);

        // Obtener los resultados de los 300 arboles

        modeloWeb.arboles.forEach((arbol) => {

            const valores = predecirArbol(
                arbol,
                muestra
            );

            valores.forEach((valor, indice) => {

                probabilidades[indice] += valor;

            });

        });

        // Promediar las probabilidades

        const cantidadArboles = modeloWeb.arboles.length;

        for (let i = 0; i < probabilidades.length; i++) {

            probabilidades[i] /= cantidadArboles;

        }

        // Identificar la clase con mayor probabilidad

        let indiceMayor = 0;

        for (let i = 1; i < probabilidades.length; i++) {

            if (
                probabilidades[i] >
                probabilidades[indiceMayor]
            ) {

                indiceMayor = i;
            }
        }

        return {
            categoria: clases[indiceMayor],
            probabilidades: probabilidades,
            clases: clases
        };
    }

    // ========================================
    // 7. MOSTRAR MENSAJES
    // ========================================

    function mostrarMensaje(mensaje) {

        resultado.replaceChildren();

        resultado.hidden = false;

        const parrafo = document.createElement("p");

        parrafo.textContent = mensaje;

        resultado.appendChild(parrafo);
    }

    // ========================================
    // 8. CREAR APARTADOS DEL INFORME
    // ========================================

    function crearApartado(
        numero,
        tituloApartado,
        estado,
        recomendaciones
    ) {

        const apartado = document.createElement("div");

        apartado.className = "analysis-section";

        const encabezado = document.createElement("div");

        encabezado.className = "analysis-section-header";

        const titulo = document.createElement("h4");

        titulo.textContent =
            `${numero}. ${tituloApartado}`;

        const etiquetaEstado = document.createElement("span");

        etiquetaEstado.className = "analysis-status";

        etiquetaEstado.textContent = estado;

        const estadoNormalizado = estado.toLowerCase();

        if (estadoNormalizado === "favorable") {
            etiquetaEstado.classList.add("status-favorable");
        } else if (estadoNormalizado === "moderado") {
            etiquetaEstado.classList.add("status-moderado");
        } else if (
            estadoNormalizado.includes("atención") ||
            estadoNormalizado.includes("mejorar") ||
            estadoNormalizado.includes("fortalecer")
        ) {
            etiquetaEstado.classList.add("status-atencion");
        } else if (estadoNormalizado.includes("recursos")) {
            etiquetaEstado.classList.add("status-recursos");
        }

        encabezado.append(
            titulo,
            etiquetaEstado
        );

        const lista = document.createElement("ul");

        recomendaciones.forEach((recomendacion) => {

            const elemento = document.createElement("li");

            elemento.textContent = recomendacion;

            lista.appendChild(elemento);
        });

        apartado.append(
            encabezado,
            lista
        );

        return apartado;
    }

    // ========================================
    // 9. ANALISIS DEL RENDIMIENTO ACADEMICO
    // ========================================

    function analizarRendimiento(datos) {

        const recomendaciones = [];

        let estado = "";

        if (datos.G1 < 10 && datos.G2 < 10) {

            estado = "Requiere atención";

            recomendaciones.push(
                "Las dos calificaciones anteriores muestran dificultades académicas."
            );

            recomendaciones.push(
                "Identificar las asignaturas y contenidos que necesitan mayor refuerzo."
            );

            recomendaciones.push(
                "Solicitar orientación docente para establecer un plan de recuperación."
            );

        } else if (datos.G1 < 10 && datos.G2 >= 10) {

            estado = "En recuperación";

            recomendaciones.push(
                "Se observa una mejora entre la primera y la segunda calificación."
            );

            recomendaciones.push(
                "Mantener los hábitos que ayudaron a conseguir esta mejora."
            );

            recomendaciones.push(
                "Continuar reforzando los contenidos que todavía presentan dificultades."
            );

        } else if (datos.G1 >= 10 && datos.G2 < 10) {

            estado = "Por mejorar";

            recomendaciones.push(
                "La segunda calificación es inferior a la primera."
            );

            recomendaciones.push(
                "Revisar los contenidos recientes y detectar posibles dificultades."
            );

            recomendaciones.push(
                "Consultar con el docente para evitar que el rendimiento siga disminuyendo."
            );

        } else {

            estado = "Favorable";

            recomendaciones.push(
                "Las dos calificaciones anteriores son iguales o superiores a 10."
            );

            recomendaciones.push(
                "Mantener la constancia y establecer nuevas metas académicas."
            );
        }

        return crearApartado(
            "01",
            "Rendimiento académico",
            estado,
            recomendaciones
        );
    }

    // ========================================
    // 10. ANALISIS DE ASISTENCIA
    // ========================================
    function analizarAsistencia(datos) {

        const recomendaciones = [];

        let estado = "";

        if (datos.absences >= 15) {

            estado = "Atención prioritaria";

            recomendaciones.push(
                `Se registran ${datos.absences} inasistencias. Es importante identificar las causas y buscar soluciones.`
            );

            recomendaciones.push(
                "Establecer un compromiso de asistencia y recuperar los contenidos pendientes."
            );

        } else if (datos.absences >= 5) {

            estado = "Por mejorar";

            recomendaciones.push(
                `Se registran ${datos.absences} inasistencias. Conviene mejorar la regularidad en la asistencia.`
            );

            recomendaciones.push(
                "Organizar las actividades académicas para evitar nuevas ausencias."
            );

        } else {

            estado = "Favorable";

            recomendaciones.push(
                datos.absences === 0
                    ? "No se registran inasistencias. Se recomienda mantener este buen hábito."
                    : datos.absences === 1
                        ? "Se registra 1 inasistencia, una cantidad relativamente baja."
                        : `Se registran ${datos.absences} inasistencias, una cantidad relativamente baja.`
            );

            recomendaciones.push(
                "Mantener la asistencia regular y continuar participando en las clases."
            );
        }

        return crearApartado(
            "02",
            "Asistencia",
            estado,
            recomendaciones
        );
    }


    // ========================================
    // 11. ANALISIS DE HABITOS DE ESTUDIO
    // ========================================

    function analizarHabitos(datos) {

        const recomendaciones = [];

        let estado = "";

        if (datos.studytime === 1) {

            estado = "Por fortalecer";

            recomendaciones.push(
                "El tiempo de estudio semanal registrado es inferior a dos horas."
            );

            recomendaciones.push(
                "Establecer sesiones frecuentes de estudio y aumentar progresivamente el tiempo de repaso."
            );

        } else if (datos.studytime === 2) {

            estado = "Moderado";

            recomendaciones.push(
                "Mantener una rutina de estudio y distribuir el tiempo entre las diferentes asignaturas."
            );

            recomendaciones.push(
                "Dedicar tiempo adicional a los contenidos que presenten mayor dificultad."
            );

        } else {

            estado = "Favorable";

            recomendaciones.push(
                "El tiempo de estudio registrado refleja una dedicación semanal importante."
            );

            recomendaciones.push(
                "Conservar los hábitos de estudio y mantener un equilibrio entre el aprendizaje y el descanso."
            );
        }

        if (datos.failures >= 2) {

            recomendaciones.push(
                `Se registran ${datos.failures} asignaturas reprobadas anteriormente. Se recomienda establecer un plan de recuperación.`
            );

        } else if (datos.failures === 1) {

            recomendaciones.push(
                "Se registra 1 asignatura reprobada anteriormente. Conviene reforzar los contenidos correspondientes."
            );

        } else {

            recomendaciones.push(
                "No se registran asignaturas reprobadas anteriormente. Se recomienda mantener el rendimiento alcanzado."
            );
        }

        if (datos.activities === "yes") {

            recomendaciones.push(
                "Continuar participando en actividades extracurriculares, manteniendo una buena organización del tiempo."
            );
        }

        return crearApartado(
            "03",
            "Hábitos de estudio e historial",
            estado,
            recomendaciones
        );
    }

    // ========================================
    // 12. ANALISIS DEL APOYO EDUCATIVO
    // ========================================

    function analizarApoyo(datos) {

        const recomendaciones = [];

        let estado = "";

        if (
            datos.schoolsup === "no" &&
            datos.famsup === "no" &&
            datos.paid === "no"
        ) {

            estado = "Apoyo por fortalecer";

            recomendaciones.push(
                "No se registra apoyo escolar adicional, acompañamiento familiar ni clases particulares."
            );

            recomendaciones.push(
                "Considerar tutorías escolares, orientación docente o espacios de estudio acompañados."
            );

        } else {

            estado = "Recursos disponibles";

            if (datos.schoolsup === "yes") {

                recomendaciones.push(
                    "Continuar utilizando el apoyo educativo adicional para reforzar el aprendizaje."
                );
            }

            if (datos.famsup === "yes") {

                recomendaciones.push(
                    "Mantener el acompañamiento familiar durante las actividades académicas."
                );
            }

            if (datos.paid === "yes") {

                recomendaciones.push(
                    "Complementar el aprendizaje con clases particulares enfocadas en los temas de mayor dificultad."
                );
            }
        }

        if (datos.internet === "no") {

            recomendaciones.push(
                "Consultar materiales educativos en bibliotecas o utilizar recursos proporcionados por el centro educativo."
            );

        } else {

            recomendaciones.push(
                "Utilizar Internet para consultar materiales y recursos educativos confiables."
            );
        }

        if (datos.higher === "yes") {

            recomendaciones.push(
                "Establecer metas académicas orientadas a continuar estudios superiores."
            );

        } else {

            recomendaciones.push(
                "Explorar opciones de formación y orientación vocacional para definir futuras metas académicas."
            );
        }

        return crearApartado(
            "04",
            "Apoyo educativo y recursos",
            estado,
            recomendaciones
        );
    }

    // ========================================
    // 13. PLAN GENERAL DE MEJORA
    // ========================================

    function crearPlanMejora(datos) {

        const plan = document.createElement("div");

        plan.className = "improvement-plan";

        const titulo = document.createElement("h4");

        titulo.textContent = "Plan de mejora sugerido";

        const lista = document.createElement("ol");

        const acciones = [];

        if (datos.G1 < 10 || datos.G2 < 10) {

            acciones.push(
                "Reforzar los contenidos de las asignaturas con calificaciones inferiores a 10."
            );
        }

        if (datos.absences >= 5) {

            acciones.push(
                "Mejorar la regularidad en la asistencia y recuperar los temas desarrollados durante las ausencias."
            );
        }

        if (datos.studytime <= 2) {

            acciones.push(
                "Establecer un horario semanal de estudio con sesiones de repaso distribuidas durante la semana."
            );
        }

        if (datos.failures >= 1) {

            acciones.push(
                "Revisar las asignaturas reprobadas e identificar los contenidos que necesitan mayor refuerzo."
            );
        }

        if (
            datos.schoolsup === "no" &&
            datos.famsup === "no"
        ) {

            acciones.push(
                "Solicitar orientación docente o buscar acompañamiento para fortalecer el aprendizaje."
            );
        }

        if (acciones.length === 0) {

            acciones.push(
                "Conservar los hábitos académicos positivos, establecer nuevas metas y revisar periódicamente los avances."
            );
        }

        acciones.slice(0, 5).forEach((accion) => {

            const elemento = document.createElement("li");

            elemento.textContent = accion;

            lista.appendChild(elemento);
        });

        plan.append(
            titulo,
            lista
        );

        return plan;
    }

    // ========================================
    // 14. MOSTRAR RESULTADO COMPLETO
    // ========================================
    function mostrarResultado(prediccion, nombre, datos) {
        resultado.replaceChildren();
        resultado.hidden = false;
        const categoria = prediccion.categoria;
        const claseCSS = categoria.toLowerCase();
        const tarjeta = document.createElement("div");
        tarjeta.className =
            `prediction-card prediction-${claseCSS}`;
        // Encabezado
        const encabezado = document.createElement("div");
        encabezado.className = "prediction-header";
        const titulo = document.createElement("h3");
        titulo.textContent = "Informe de EduPredict";
        encabezado.appendChild(titulo);
        tarjeta.appendChild(encabezado);
        // Nombre opcional
        if (nombre.trim() !== "") {
            const identificacion = document.createElement("p");
            identificacion.className = "prediction-student";
            identificacion.textContent =
                `Estudiante: ${nombre}`;
            tarjeta.appendChild(identificacion);
        }
        // Categoria predicha
        const etiqueta = document.createElement("p");
        etiqueta.className = "prediction-label";
        etiqueta.textContent = categoria;
        tarjeta.appendChild(etiqueta);
        const descripcion = document.createElement("p");
        descripcion.className = "prediction-description";
        const descripciones = {
            "Bajo":
                "El modelo estima un nivel de rendimiento académico bajo.",
            "Medio":
                "El modelo estima un nivel de rendimiento académico medio.",
            "Alto":
                "El modelo estima un nivel de rendimiento académico alto."
        };
        descripcion.textContent = descripciones[categoria];
        tarjeta.appendChild(descripcion);
        // ========================================
        // DISTRIBUCION DE PROBABILIDADES
        // ========================================
        const subtitulo = document.createElement("h4");
        subtitulo.textContent =
            "Distribución estimada del modelo";
        tarjeta.appendChild(subtitulo);
        const contenedorBarras = document.createElement("div");
        contenedorBarras.className = "prediction-bars";
        const ordenVisual = ["Bajo", "Medio", "Alto"];
        ordenVisual.forEach((nombreClase) => {
            const indice =
                prediccion.clases.indexOf(nombreClase);
            const porcentaje =
                prediccion.probabilidades[indice] * 100;
            const fila = document.createElement("div");
            fila.className = "prediction-bar-row";
            const etiquetaClase = document.createElement("span");
            etiquetaClase.textContent = nombreClase;
            const pista = document.createElement("div");
            pista.className = "prediction-bar-track";
            const relleno = document.createElement("div");
            relleno.className =
                `prediction-bar-fill prediction-fill-${nombreClase.toLowerCase()}`;
            relleno.style.width = `${porcentaje}%`;
            pista.appendChild(relleno);
            const valor = document.createElement("strong");
            valor.textContent =
                `${porcentaje.toFixed(2)}%`;
            fila.append(
                etiquetaClase,
                pista,
                valor
            );
            contenedorBarras.appendChild(fila);
        });
        tarjeta.appendChild(contenedorBarras);
        // ========================================
        // ANALISIS PERSONALIZADO
        // ========================================
        const tituloAnalisis = document.createElement("h4");
        tituloAnalisis.textContent =
            "Análisis personalizado del estudiante";
        tituloAnalisis.style.marginTop = "35px";
        tituloAnalisis.style.marginBottom = "20px";
        tarjeta.appendChild(tituloAnalisis);
        tarjeta.appendChild(
            analizarRendimiento(datos)
        );
        tarjeta.appendChild(
            analizarAsistencia(datos)
        );
        tarjeta.appendChild(
            analizarHabitos(datos)
        );
        tarjeta.appendChild(
            analizarApoyo(datos)
        );
        // Plan de mejora
        tarjeta.appendChild(
            crearPlanMejora(datos)
        );
        // Nota explicativa
        const nota = document.createElement("p");
        nota.className = "prediction-note";
        nota.textContent =
            "La categoría y sus probabilidades son generadas por el modelo Random Forest. Los apartados y recomendaciones se construyen mediante reglas de análisis de las respuestas ingresadas. Este informe es orientativo y no constituye un diagnóstico definitivo.";
        tarjeta.appendChild(nota);
        resultado.appendChild(tarjeta);
        resultado.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });
    }
    // ========================================
    // 15. ENVIAR FORMULARIO
    // ========================================

    // ========================================
    // 15. CASOS DE PRUEBA PRECARGADOS
    // ========================================

    const casosPrueba = {

        bajo: {
            age: 18,
            Medu: 1,
            Fedu: 1,
            traveltime: 3,
            studytime: 1,
            failures: 2,
            schoolsup: "no",
            famsup: "no",
            paid: "no",
            activities: "no",
            higher: "yes",
            internet: "yes",
            absences: 15,
            G1: 6,
            G2: 7
        },

        medio: {
            age: 17,
            Medu: 2,
            Fedu: 2,
            traveltime: 2,
            studytime: 2,
            failures: 1,
            schoolsup: "yes",
            famsup: "yes",
            paid: "no",
            activities: "yes",
            higher: "yes",
            internet: "yes",
            absences: 5,
            G1: 11,
            G2: 12
        },

        alto: {
            age: 17,
            Medu: 4,
            Fedu: 4,
            traveltime: 1,
            studytime: 4,
            failures: 0,
            schoolsup: "no",
            famsup: "yes",
            paid: "yes",
            activities: "yes",
            higher: "yes",
            internet: "yes",
            absences: 1,
            G1: 16,
            G2: 17
        }
    };

    const botonesEjemplo = document.querySelectorAll(
        "[data-example]"
    );

    const mensajeEjemplo = document.getElementById(
        "mensaje-ejemplo"
    );

    botonesEjemplo.forEach((boton) => {

        boton.addEventListener("click", () => {

            const tipo = boton.dataset.example;
            const datosEjemplo = casosPrueba[tipo];

            if (!datosEjemplo) {
                return;
            }

            // Cargar los datos en los campos del formulario

            Object.entries(datosEjemplo).forEach(([campo, valor]) => {

                formulario.elements[campo].value = valor;

            });

            // Limpiar el nombre para identificarlo como ejemplo

            document.getElementById(
                "nombre_estudiante"
            ).value = `Caso de prueba: ${tipo}`;

            // Limpiar el resultado anterior

            resultado.replaceChildren();
            resultado.hidden = true;

            // Mostrar mensaje de confirmación

            if (mensajeEjemplo) {

                mensajeEjemplo.textContent =
                    "Datos del ejemplo cargados correctamente. Pulsa «Analizar rendimiento» para obtener la predicción.";

            }

            formulario.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        });

    });

    // ========================================
    // 16. ENVIAR FORMULARIO
    // ========================================
    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        if (!modeloWeb) {
            mostrarMensaje(
                "El modelo todavia no esta disponible."
            );
            return;
        }
        if (!formulario.reportValidity()) {
            return;
        }
        try {
            const formularioDatos = new FormData(formulario);
            const datos = Object.fromEntries(
                formularioDatos.entries()
            );
            // Convertir variables numericas
            modeloWeb.variables_numericas.forEach((variable) => {
                datos[variable] = Number(datos[variable]);
            });
            // Identificacion opcional
            const nombre = document.getElementById(
                "nombre_estudiante"
            ).value;
            // Ejecutar prediccion
            const prediccion = predecirRendimiento(datos);
            console.log(
                "Datos recibidos:",
                datos
            );
            console.log(
                "Prediccion:",
                prediccion
            );
            // Mostrar informe completo
            mostrarResultado(
                prediccion,
                nombre,
                datos
            );
        } catch (error) {
            console.error(
                "Error al realizar la prediccion:",
                error
            );
            mostrarMensaje(
                "Ocurrio un error al procesar los datos. Revisa la informacion ingresada."
            );
        }
    });
    // ========================================
    // 16. LIMPIAR RESULTADO AL REINICIAR
    // ========================================
    formulario.addEventListener("reset", () => {
        resultado.replaceChildren();
        resultado.hidden = true;
    });
});