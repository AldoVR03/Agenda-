import { initShared } from "./shared.js";
import { guardarCita, obtenerPacientes, obtenerCitasPorDiaHora, obtenerCitasPorFiltro, obtenerProfesional } from "../firebase/db.js";

initShared();

const formCita = document.getElementById("form-cita");
const citaError = document.getElementById("cita-error");
const citaExito = document.getElementById("cita-exito");
const selectPaciente = document.getElementById("cita-paciente");
const selectActividad = document.getElementById("cita-actividad");
const selectBox = document.getElementById("cita-box");
const infoExtra = document.getElementById("paciente-info-extra");
const optBox2 = document.getElementById("opt-box2");
const optBox3 = document.getElementById("opt-box3");

let listaPacientes = [];
let listaProfesionales = [];

async function cargarPacientesMenuDesplegable() {
    listaPacientes = await obtenerPacientes();
    selectPaciente.innerHTML = '<option value="">Seleccione un paciente...</option>';

    listaPacientes.forEach((p) => {
        const option = document.createElement("option");
        option.value = p.id;
        option.textContent = `${p.nombre} ${p.apellido} (${p.rut})${p.discapacitado ? ' - [Discapacitado]' : ''}`;
        selectPaciente.appendChild(option);
    });
}

// Lógica de Box para pacientes con discapacidad
selectPaciente.addEventListener("change", (e) => {
    const pacienteId = e.target.value;
    if (!pacienteId) {
        infoExtra.style.display = "none";
        optBox2.disabled = false;
        optBox3.disabled = false;
        return;
    }

    const pacienteData = listaPacientes.find(p => p.id === pacienteId);
    if (pacienteData && pacienteData.discapacitado) {
        infoExtra.textContent = "El paciente seleccionado requiere Box para personas con movilidad reducida.";
        infoExtra.style.display = "block";
        selectBox.value = "Box 1"; // Auto-seleccionar
        optBox2.disabled = true;
        optBox3.disabled = true;
    } else {
        // Si no es discapacitado, verificar si la actividad no es taller
        if (selectActividad.value !== "taller") {
            infoExtra.style.display = "none";
        }
        optBox2.disabled = false;
        optBox3.disabled = false;
    }
});

selectActividad.addEventListener("change", (e) => {
    if (e.target.value === "taller") {
        selectBox.value = "Box 1";
        infoExtra.textContent = "Los talleres grupales deben realizarse en el Box 1.";
        infoExtra.style.display = "block";
        optBox2.disabled = true;
        optBox3.disabled = true;
    } else {
        // Re-trigger patient logic just in case
        selectPaciente.dispatchEvent(new Event('change'));
    }
});


formCita.addEventListener("submit", async (e) => {
    e.preventDefault();
    citaError.style.display = "none";
    citaExito.style.display = "none";
    document.getElementById("btn-submit-cita").disabled = true;

    const pacienteId = document.getElementById("cita-paciente").value;
    const profesionalId = document.getElementById("cita-profesional").value;
    const actividad = document.getElementById("cita-actividad").value;
    const dia = document.getElementById("cita-dia").value;
    const hora = document.getElementById("cita-hora").value;
    const box = document.getElementById("cita-box").value;

    try {
        const citasMismoHorario = await obtenerCitasPorDiaHora(dia, hora);

        if (citasMismoHorario.length >= 3) {
            throw new Error(`Los 3 Boxes ya están ocupados para el día ${dia} a las ${hora}.`);
        }

        if (citasMismoHorario.find(c => c.box === box)) {
            throw new Error(`El ${box} ya está ocupado a esa hora por otro profesional.`);
        }

        if (actividad === "taller" && box !== "Box 1") {
            throw new Error(`Los talleres grupales solo se pueden realizar en el Box 1 (Box accesible).`);
        }

        const pacienteData = listaPacientes.find(p => p.id === pacienteId);
        if (pacienteData.discapacitado && box !== "Box 1") {
            throw new Error(`El paciente es persona con discapacidad y solo puede ser atendido en el Box 1 (Accesible).`);
        }

        if (citasMismoHorario.find(c => c.profesionalId === profesionalId)) {
            throw new Error(`Este profesional ya tiene una atención agendada a esa hora.`);
        }

        const citasPaciente = await obtenerCitasPorFiltro("pacienteId", pacienteId);
        const citaMismoProf = citasPaciente.find(c => c.profesionalId === profesionalId);

        if (citaMismoProf) {
            throw new Error(`Este paciente ya tiene una cita con este profesional. Solo 1 cita permitida.`);
        }

        const nuevaCita = {
            pacienteId: pacienteId,
            pacienteNombre: `${pacienteData.nombre} ${pacienteData.apellido}`,
            profesionalId: profesionalId,
            actividad: actividad,
            dia: dia,
            hora: hora,
            box: box,
            timestamp: new Date()
        };

        await guardarCita(nuevaCita);

        formCita.reset();
        citaExito.textContent = "Cita agendada correctamente";
        citaExito.style.display = "block";

        // reset visual elements
        selectPaciente.dispatchEvent(new Event('change'));

        setTimeout(() => {
            citaExito.style.display = "none";
            window.location.href = "agenda.html";
        }, 2000);

    } catch (error) {
        citaError.textContent = error.message;
        citaError.style.display = "block";
    } finally {
        document.getElementById("btn-submit-cita").disabled = false;
    }
});

async function cargarProfesionalesMenuDesplegable() {

    const selectProfesional = document.getElementById("cita-profesional");

    listaProfesionales = await obtenerProfesional();

    selectProfesional.innerHTML = '<option value="">Seleccione un profesional...</option>';

    listaProfesionales.forEach((p) => {

        const option = document.createElement("option");

        option.value = p.id;

        option.textContent = `${p.nombre} ${p.apellido} (${p.profesion})`;

        selectProfesional.appendChild(option);

    });

}

document.addEventListener("DOMContentLoaded", () => {
    cargarPacientesMenuDesplegable();
    cargarProfesionalesMenuDesplegable();
});
