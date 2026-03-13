import { obtenerPacientePorRut, obtenerProfesional, obtenerCitasPorDiaProfesional, guardarCita, obtenerCitasPorFiltro, obtenerCitasPorDiaHora } from "../firebase/db.js";

const inputRut = document.getElementById("rut");
const inputFecha = document.getElementById("fecha");
const selectHora = document.getElementById("hora");
const selectProfesional = document.getElementById("profesional");
const selectBox = document.getElementById("box");
const checkDiscapacidad = document.getElementById("discapacidad");
const form = document.getElementById("form-solicitud");
const mensaje = document.getElementById("mensaje");

const HORAS = ["08:00", "09:00", "10:00", "11:00", "12:00", "14:00", "15:00", "16:00"];

//Filtra caracteres no deseados y aplica formato 12.345.678-9

function formatearRUT(rut) {
    let valor = rut.replace(/[^0-9kK]/g, '');
    if (valor.length > 9) valor = valor.slice(0, 9);
    if (valor.length === 0) return '';
    let cuerpo = valor.slice(0, -1);
    let dv = valor.slice(-1).toUpperCase();
    if (valor.length === 1) return valor.toUpperCase();
    cuerpo = cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return `${cuerpo}-${dv}`;
}

// Evento para formatear mientras el usuario escribe
inputRut.addEventListener("input", (e) => {
    e.target.value = formatearRUT(e.target.value);
});

async function cargarProfesionales() {
    try {
        const profesionales = await obtenerProfesional();
        selectProfesional.innerHTML = '<option value="" selected disabled>Seleccione un profesional</option>';

        if (profesionales.length === 0) {
            mensaje.textContent = "No hay profesionales disponibles.";
            return;
        }
        profesionales.forEach(p => {
            const option = document.createElement("option");
            option.value = p.id;
            option.textContent = `${p.nombre} ${p.apellido} - ${p.profesion}`;
            option.dataset.nombre = p.nombre;
            option.dataset.apellido = p.apellido;
            option.dataset.profesion = p.profesion;
            selectProfesional.appendChild(option);
        });
    } catch (error) {
        console.error("Error al cargar profesionales:", error);
        mensaje.textContent = "Error al conectar con el servidor.";
    }
}

async function actualizarHoras() {
    const fecha = inputFecha.value;
    const profesionalId = selectProfesional.value;

    if (!fecha || !profesionalId) return;

    selectHora.innerHTML = '<option value="">Cargando...</option>';
    selectBox.innerHTML = '<option value="">Seleccione una hora primero</option>';

    try {
        const todasLasCitasDia = await obtenerCitasPorFiltro("dia", fecha);
        selectHora.innerHTML = '<option value="" disabled selected>Seleccione una hora</option>';

        let horasDisponibles = false;

        HORAS.forEach(hora => {
            const citasEnEsaHora = todasLasCitasDia.filter(c => c.hora === hora);
            const profOcupado = citasEnEsaHora.some(c => c.profesionalId === profesionalId);

            if (!profOcupado && citasEnEsaHora.length < 3) {
                const option = document.createElement("option");
                option.value = hora;
                option.textContent = hora;
                selectHora.appendChild(option);
                horasDisponibles = true;
            }
        });

        if (!horasDisponibles) {
            selectHora.innerHTML = '<option value="">Sin disponibilidad</option>';
        }
    } catch (error) {
        console.error(error);
        mensaje.textContent = "Error al consultar disponibilidad.";
    }
}

async function actualizarBoxes() {
    const fecha = inputFecha.value;
    const hora = selectHora.value;
    const esDiscapacitado = checkDiscapacidad.checked;

    if (!fecha || !hora) return;

    selectBox.innerHTML = '<option value="">Cargando boxes...</option>';

    try {
        const citasEnHorario = await obtenerCitasPorDiaHora(fecha, hora);
        const boxesOcupados = citasEnHorario.map(c => c.box);

        selectBox.innerHTML = "";

        if (esDiscapacitado) {
            const option = document.createElement("option");
            option.value = "Box 1";
            option.textContent = "Box 1 (Accesible)";

            if (boxesOcupados.includes("Box 1")) {
                option.disabled = true;
                option.textContent += " - OCUPADO";
                mensaje.textContent = "El Box accesible está ocupado en este horario. Elija otra hora.";
                selectBox.appendChild(option);
                selectBox.value = "";
            } else {
                mensaje.textContent = "";
                selectBox.appendChild(option);
                selectBox.value = "Box 1";
            }
            selectBox.disabled = true;
        } else {
            selectBox.disabled = false;
            const boxes = ["Box 1", "Box 2", "Box 3"];
            let algunoLibre = false;

            const defaultOpt = document.createElement("option");
            defaultOpt.value = "";
            defaultOpt.textContent = "Seleccione un Box";
            defaultOpt.disabled = true;
            defaultOpt.selected = true;
            selectBox.appendChild(defaultOpt);

            boxes.forEach(b => {
                if (!boxesOcupados.includes(b)) {
                    const option = document.createElement("option");
                    option.value = b;
                    option.textContent = b;
                    selectBox.appendChild(option);
                    algunoLibre = true;
                }
            });

            if (!algunoLibre) {
                selectBox.innerHTML = '<option value="">No quedan boxes libres</option>';
            }
        }
    } catch (error) {
        console.error(error);
    }
}

form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const rut = inputRut.value.trim();
    const fecha = inputFecha.value;
    const hora = selectHora.value;
    const profesionalId = selectProfesional.value;
    const profesionalOption = selectProfesional.selectedOptions[0];
    const boxSeleccionado = selectBox.value;

    if (!rut || !fecha || !hora || !profesionalId || !boxSeleccionado) {
        mensaje.textContent = "Complete todos los campos incluyendo el Box";
        mensaje.style.color = "red";
        return;
    }

    try {
        mensaje.textContent = "Procesando...";
        const paciente = await obtenerPacientePorRut(rut);

        const datosCitaBase = {
            rut: rut,
            profesionalId: profesionalId,
            profesionalNombre: profesionalOption.dataset.nombre,
            profesionalApellido: profesionalOption.dataset.apellido,
            profesionalProfesion: profesionalOption.dataset.profesion,
            dia: fecha,
            hora: hora,
            box: boxSeleccionado,
            actividad: "individual",
            origen: "web",
            timestamp: new Date().toISOString()
        };

        if (paciente) {
            const nuevaCita = {
                ...datosCitaBase,
                pacienteId: paciente.id,
                pacienteNombre: `${paciente.nombre} ${paciente.apellido}`,
                estado: "pendiente"
            };
            await guardarCita(nuevaCita);
            mensaje.textContent = "Hora solicitada correctamente";
        } else {
            const nuevaSolicitud = {
                ...datosCitaBase,
                pacienteId: null,
                pacienteNombre: "PACIENTE NO REGISTRADO",
                estado: "requiere_registro",
                esDiscapacitado: checkDiscapacidad.checked
            };
            await guardarCita(nuevaSolicitud);
            mensaje.textContent = "Solicitud registrada. Presente su documentación al asistir.";
        }

        mensaje.style.color = "green";
        form.reset();
        selectHora.innerHTML = '<option value="">Seleccione una fecha primero</option>';
        selectBox.innerHTML = '<option value="">Seleccione una hora primero</option>';
        selectBox.disabled = false;

    } catch (error) {
        console.error(error);
        mensaje.textContent = "Error al procesar la solicitud";
        mensaje.style.color = "red";
    }
});

document.addEventListener("DOMContentLoaded", cargarProfesionales);

inputFecha.addEventListener("change", actualizarHoras);
selectProfesional.addEventListener("change", actualizarHoras);
selectHora.addEventListener("change", actualizarBoxes);
checkDiscapacidad.addEventListener("change", () => {
    if (selectHora.value) actualizarBoxes();
});