import { initShared } from "./shared.js";
import { guardarPaciente, obtenerPacientes, eliminarPaciente, validarRUT } from "../firebase/db.js";

initShared();

const btnNuevo = document.getElementById("btn-nuevo-paciente");
const btnVolver = document.getElementById("btn-volver-lista");
const panelLista = document.getElementById("panel-pacientes");
const panelForm = document.getElementById("panel-form-paciente");
const formPaciente = document.getElementById("form-paciente");
const pacienteError = document.getElementById("paciente-error");
const buscarPaciente = document.getElementById("buscar-paciente");
const bodyPacientes = document.getElementById("body-pacientes");
const inputRut = document.getElementById("pac-rut");

let listaPacientes = [];

function formatearRUT(rut) {
    let valor = rut.replace(/[^0-9kK]/g, '');
    if (valor.length > 9) valor = valor.slice(0, 9);
    if (valor.length === 0) return '';
    let cuerpo = valor.slice(0, -1);
    let dv = valor.slice(-1).toUpperCase();
    if (valor.length === 1) return valor;
    cuerpo = cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return `${cuerpo}-${dv}`;
}

const inputTelefono = document.getElementById("pac-telefono");

inputRut.addEventListener("input", (e) => {
    e.target.value = formatearRUT(e.target.value);
});

inputTelefono.addEventListener("input", (e) => {
    let valor = e.target.value;

    // Si el usuario intenta borrar el prefijo, lo restauramos
    if (!valor.startsWith("+569")) {
        // Extraemos solo los numeros que no sean del prefijo original si es que quedan
        let numerosAdicionales = valor.replace(/\+569/g, "").replace(/[^0-9]/g, "");
        valor = "+569" + numerosAdicionales;
    }

    // Dejar solo los números después del prefijo
    let base = valor.substring(4).replace(/[^0-9]/g, "");

    // Limitar a máximo 8 dígitos
    if (base.length > 8) {
        base = base.substring(0, 8);
    }

    e.target.value = "+569" + base;
});

// Inicializar el input con el prefijo si está vacío (por ejemplo al hacer click)
inputTelefono.addEventListener("focus", (e) => {
    if (e.target.value === "") {
        e.target.value = "+569";
    }
});

btnNuevo.addEventListener("click", () => {
    panelLista.style.display = "none";
    panelForm.style.display = "block";
});

btnVolver.addEventListener("click", () => {
    panelForm.style.display = "none";
    panelLista.style.display = "block";
});

formPaciente.addEventListener("submit", async (e) => {
    e.preventDefault();
    pacienteError.style.display = "none";
    const rutValue = document.getElementById("pac-rut").value;

    if (!validarRUT(rutValue)) {
        pacienteError.textContent = "RUT inválido. Verifique e intente nuevamente.";
        pacienteError.style.display = "block";
        return;
    }
    const nuevoPaciente = {
        rut: document.getElementById("pac-rut").value,
        nombre: document.getElementById("pac-nombre").value,
        apellido: document.getElementById("pac-apellido").value,
        telefono: document.getElementById("pac-telefono").value,
        discapacitado: document.getElementById("pac-discapacidad").checked,
        observaciones: document.getElementById("pac-obs").value
    };

    try {
        await guardarPaciente(nuevoPaciente);
        formPaciente.reset();
        panelForm.style.display = "none";
        panelLista.style.display = "block";
        cargarDatos();
        alert("Paciente registrado con éxito.");
    } catch (error) {
        pacienteError.textContent = "Error al guardar paciente: " + error.message;
        pacienteError.style.display = "block";
    }
});

async function cargarPaciente() {
    listaPacientes = await obtenerPacientes();
    renderizarTabla(listaPacientes);
}

function renderizarTabla(pacientes) {
    bodyPacientes.innerHTML = "";
    pacientes.forEach(p => {
        const tr = document.createElement("tr");
        const spanDesc = p.discapacitado ? 'Sí' : 'No';
        tr.innerHTML = `
      <td>${p.rut}</td>
      <td>${p.nombre}</td>
      <td>${p.apellido}</td>
      <td>${p.telefono}</td>
      <td>${spanDesc}</td>
      <td>${p.observaciones || "-"}</td>
      <td> 
        <button class="btn-eliminar btn-outline" data-id="${p.id}" style="padding: 0.2rem 0.5rem; font-size: 0.8rem; background-color:#e74c3c; color:white; border:none;">
          Eliminar
        </button>
      </td>
    `;
        bodyPacientes.appendChild(tr);
    });
    document.querySelectorAll('.btn-eliminar').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            if (confirm('¿Estás seguro de eliminar a este paciente?')) {
                const id = e.target.getAttribute('data-id');
                try {
                    await eliminarPaciente(id);
                    alert("Paciente eliminado correctamente.");
                    cargarPaciente();
                } catch (error) {
                    alert('Error al eliminar: ' + error.message);
                }
            }
        });
    });
}

buscarPaciente.addEventListener("input", (e) => {
    // Formatear la entrada en tiempo real usando la función existente
    const valorFormateado = formatearRUT(e.target.value);
    e.target.value = valorFormateado;

    // Filtrar solo por RUT
    const texto = valorFormateado.toLowerCase();
    const filtrados = listaPacientes.filter(p =>
        p.rut.toLowerCase().includes(texto)
    );
    renderizarTabla(filtrados);
});

document.addEventListener("DOMContentLoaded", cargarPaciente);
