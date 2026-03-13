import { initShared } from "./shared.js";
import { escucharCitasRealtime, actualizarCita, eliminarCita, obtenerCitasPorDiaHora, obtenerProfesional } from "../firebase/db.js";

// Inicializar control de sesión y Navbar
initShared();

const contenedorGrilla = document.getElementById("contenedor-grilla-horas");

// Elementos del Modal
const modalCita = document.getElementById("modal-cita");
const btnCerrarModal = document.getElementById("btn-cerrar-modal");
const formEditar = document.getElementById("form-editar-cita");
const btnCancelarCita = document.getElementById("btn-cancelar-cita");
const modalError = document.getElementById("modal-error");

const HORAS_ATENCION = ["08:00", "09:00", "10:00", "11:00", "12:00", "14:00", "15:00", "16:00"];

// contenedor de la leyenda de profesionales
const bodyProfesionales = document.getElementById("list-profesionales");

let semanaActualFechas = [];
let todasLasCitas = [];
let listaProfesionales = [];

function obtenerFechasSemana(fechaReferencia) {
    const fechas = [];
    const date = new Date(fechaReferencia + "T00:00:00");
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    const lunes = new Date(date.setDate(diff));

    for (let i = 0; i < 5; i++) {
        const d = new Date(lunes);
        d.setDate(lunes.getDate() + i);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        fechas.push(`${yyyy}-${mm}-${dd}`);
    }
    return fechas;
}

function inicializarSelectorSemana() {
    const filtroSemana = document.getElementById("filtro-semana");
    const btnAnt = document.getElementById("btn-semana-ant");
    const btnSig = document.getElementById("btn-semana-sig");

    if (!filtroSemana.value) {
        const hoy = new Date();
        const yyyy = hoy.getFullYear();
        const mm = String(hoy.getMonth() + 1).padStart(2, '0');
        const dd = String(hoy.getDate()).padStart(2, '0');
        filtroSemana.value = `${yyyy}-${mm}-${dd}`;
    }

    semanaActualFechas = obtenerFechasSemana(filtroSemana.value);

    // Función auxiliar para actualizar
    const actualizarFiltro = (fechaElemento) => {
        const yyyy = fechaElemento.getFullYear();
        const mm = String(fechaElemento.getMonth() + 1).padStart(2, '0');
        const dd = String(fechaElemento.getDate()).padStart(2, '0');
        filtroSemana.value = `${yyyy}-${mm}-${dd}`;

        // Disparar evento change manualmente
        const evento = new Event("change");
        filtroSemana.dispatchEvent(evento);
    };

    btnAnt.addEventListener("click", () => {
        const currentDate = new Date(filtroSemana.value + "T00:00:00");
        currentDate.setDate(currentDate.getDate() - 7);
        actualizarFiltro(currentDate);
    });

    btnSig.addEventListener("click", () => {
        const currentDate = new Date(filtroSemana.value + "T00:00:00");
        currentDate.setDate(currentDate.getDate() + 7);
        actualizarFiltro(currentDate);
    });

    filtroSemana.addEventListener("change", (e) => {
        if (!e.target.value) return;
        semanaActualFechas = obtenerFechasSemana(e.target.value);
        renderizarBaseGrilla();
        renderizarCitas();
    });
}

function renderizarBaseGrilla() {
    contenedorGrilla.innerHTML = "";
    let insertadoColacion = false;

    const nombresDias = ["lunes", "martes", "miercoles", "jueves", "viernes"];
    const nombresDiasCapitalizados = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"];

    semanaActualFechas.forEach((fechaStr, index) => {
        const cabecera = document.getElementById(`cabecera-${nombresDias[index]}`);
        if (cabecera) {
            const [, , dd] = fechaStr.split("-");
            cabecera.textContent = `${nombresDiasCapitalizados[index]} ${dd}`;
        }
    });

    HORAS_ATENCION.forEach(hora => {
        if (hora === "14:00" && !insertadoColacion) {
            contenedorGrilla.insertAdjacentHTML("beforeend", `
        <div class="celda-hora fila-colacion">13:00<br><small></small></div>
        <div class="celda-dia fila-colacion" style="grid-column: span 5; justify-content:center;">HORARIO PROTEGIDO (COLACIÓN)</div>
      `);
            insertadoColacion = true;
        }

        let divHora = document.createElement("div");
        divHora.className = "celda-hora";
        divHora.textContent = hora;
        contenedorGrilla.appendChild(divHora);

        semanaActualFechas.forEach(fecha => {
            let divDia = document.createElement("div");
            divDia.className = "celda-dia";
            divDia.id = `celda-${fecha}-${hora.replace(":", "")}`;
            contenedorGrilla.appendChild(divDia);
        });
    });
}

// Abrir modal con datos
function abrirModal(cita) {
    modalError.style.display = "none";

    const profesional = listaProfesionales.find(p => p.id === cita.profesionalId);

    const nombreProfesional = profesional
        ? `${profesional.nombre} ${profesional.apellido}`
        : "Profesional";

    document.getElementById("modal-cita-id").value = cita.id;
    document.getElementById("modal-paciente-id").value = cita.pacienteId;
    document.getElementById("modal-cita-profesional").value = cita.profesionalId;
    document.getElementById("modal-cita-actividad").value = cita.actividad;
    document.getElementById("modal-cita-box").value = cita.box;

    document.getElementById("modal-paciente-nombre").textContent = cita.pacienteNombre;

    document.getElementById("modal-prof-act").textContent =
        `${nombreProfesional} | ${cita.actividad} | ${cita.box}`;

    document.getElementById("modal-dia").value = cita.dia;
    document.getElementById("modal-hora").value = cita.hora;

    modalCita.classList.add("activo");
}

function inicializarAgenda() {
    inicializarSelectorSemana();
    cargarProfesional();
    renderizarBaseGrilla();

    escucharCitasRealtime((citas) => {
        todasLasCitas = citas;
        renderizarCitas();
    });
}

function renderizarCitas() {
    // Limpiar visualización en celdas
    document.querySelectorAll(".celda-dia").forEach(celda => {
        if (!celda.classList.contains("fila-colacion")) {
            celda.innerHTML = "";
        }
    });

    // Insertar bloques
    todasLasCitas.forEach((cita) => {
        const idCelda = `celda-${cita.dia}-${cita.hora.replace(":", "")}`;
        const celda = document.getElementById(idCelda);

        if (celda) {
            let divCita = document.createElement("div");
            divCita.className = "cita-bloque";
            const profesional = listaProfesionales.find(p => p.id === cita.profesionalId);
            const nombreProfesional = profesional
                ? `${profesional.nombre} ${profesional.apellido}`
                : "Profesional";
            if (profesional) {
                divCita.style.backgroundColor = profesional.color;
            } else {
                divCita.style.backgroundColor = "#95a5a6";
            }

            divCita.innerHTML = `
                <strong>${cita.pacienteNombre}</strong>
                <span class="cita-detalles">
                ${nombreProfesional}<br>
                ${cita.actividad} | ${cita.box}
                </span>
            `;

            divCita.addEventListener("click", () => abrirModal(cita));

            celda.appendChild(divCita);
        }
    });
}

// Cerrar modal
btnCerrarModal.addEventListener("click", () => {
    modalCita.classList.remove("activo");
});

// Guardar cambios (Editar)
formEditar.addEventListener("submit", async (e) => {
    e.preventDefault();
    modalError.style.display = "none";

    const idCita = document.getElementById("modal-cita-id").value;
    const nuevoDia = document.getElementById("modal-dia").value;
    const nuevaHora = document.getElementById("modal-hora").value;
    const profId = document.getElementById("modal-cita-profesional").value;
    const caja = document.getElementById("modal-cita-box").value;

    try {
        // Validar si el bloque está lleno para ESE nuevo horario
        const citasMismoHorario = await obtenerCitasPorDiaHora(nuevoDia, nuevaHora);

        // Excluir la propia cita de las validaciones, por si no cambió la hora
        const otrasCitas = citasMismoHorario.filter(c => c.id !== idCita);

        if (otrasCitas.length >= 3) {
            throw new Error(`Los 3 Boxes ya están ocupados para el día ${nuevoDia} a las ${nuevaHora}.`);
        }

        if (otrasCitas.find(c => c.box === caja)) {
            throw new Error(`El ${caja} ya está ocupado a esa hora por otro profesional.`);
        }

        if (otrasCitas.find(c => c.profesionalId === profId)) {
            throw new Error(`Este profesional ya tiene una atención agendada a esa hora y día.`);
        }

        await actualizarCita(idCita, { dia: nuevoDia, hora: nuevaHora });
        modalCita.classList.remove("activo");

    } catch (error) {
        modalError.textContent = error.message;
        modalError.style.display = "block";
    }
});

// Cancelar Cita (Eliminar)
btnCancelarCita.addEventListener("click", async () => {
    const idCita = document.getElementById("modal-cita-id").value;
    if (confirm("¿Estás seguro de que deseas cancelar y eliminar esta cita de la agenda?")) {
        try {
            await eliminarCita(idCita);
            modalCita.classList.remove("activo");
        } catch (error) {
            modalError.textContent = "Error al intentar eliminar: " + error.message;
            modalError.style.display = "block";
        }
    }
});

// cargar profesionales desde firebase
async function cargarProfesional() {
    try {
        listaProfesionales = await obtenerProfesional();
        renderizarProfesional();
    } catch (error) {
        console.error("Error cargando profesionales:", error);
    }
}

function renderizarProfesional() {

    bodyProfesionales.innerHTML = "";

    listaProfesionales.forEach(p => {

        const div = document.createElement("div");
        div.className = "leyenda-item";

        const colorBox = document.createElement("div");
        colorBox.className = "color-box";

        // usa los colores que ya tienes definidos en tu sistema
        colorBox.style.backgroundColor = p.color;

        div.appendChild(colorBox);
        div.append(" " + p.nombre);

        bodyProfesionales.appendChild(div);

    });

}

document.addEventListener("DOMContentLoaded", inicializarAgenda);
