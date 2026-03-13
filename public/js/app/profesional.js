import { initShared } from "./shared.js";
import { guardarProfesional, obtenerProfesional, crearUsuarioAuth, obtenerUsuario, eliminarProfesional, restablecerClaveProfesional } from "../firebase/db.js";
import { auth } from "../firebase/config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js";
// Ejecuta esta funcion para inicializar la sesion y el header

initShared();

const panleLista = document.getElementById("panel-profesionales")
const panelForm = document.getElementById("panel-form-profesional")
const btnNuevo = document.getElementById("btn-nuevo-profesional")
// Esta seccion es para farle la funcion "volver a" al boton
const btnVolver = document.getElementById("btn-volver-lista")
//
const nombProfesional = document.getElementById("nombreProfesional")
const apellProfesional = document.getElementById("apellidoProfesional")
const rutProfesional = document.getElementById("rutProfesional")
const correoProfesional = document.getElementById("correoProfesional")
const profProfesional = document.getElementById("profesionProfesional")
const rolProfesional = document.getElementById("rolProfesional")
const optSuperAdmin = document.getElementById("opt-superadmin")
const colorProfesional = document.getElementById("colorProfesional")
const buscarProfesional = document.getElementById("buscar-profesional")
const passProfesional = document.getElementById("claveProfesional")
let rolActualDelSupervisor = null; // Para guardar el rol del que está logueado

// Formatear RUT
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

rutProfesional.addEventListener("input", (e) => {
    e.target.value = formatearRUT(e.target.value);
});

buscarProfesional.addEventListener("input", (e) => {
    const valorFormateado = formatearRUT(e.target.value);
    e.target.value = valorFormateado;

    const texto = valorFormateado.toLowerCase();
    const filtrados = listaProfesionales.filter(p =>
        p.rut.toLowerCase().includes(texto)
    );
    renderizarTabla(filtrados);
});

//
const formProfecional = document.getElementById("form-profesional")
const bodyProfesionales = document.getElementById("body-profesionales")

//

// Revisa el rol del usuario conectado para ver qué opciones de creación tiene
onAuthStateChanged(auth, async (user) => {
    if (user) {
        const userData = await obtenerUsuario(user.uid);
        if (userData) {
            rolActualDelSupervisor = userData.rol;

            // Si el que inició sesión es admin, el único que puede elegir es trabajador.
            // Ocultamos la opción Admin para él.
            if (rolActualDelSupervisor === 'admin') {
                const opcionAdmin = Array.from(rolProfesional.options).find(opt => opt.value === 'admin');
                if (opcionAdmin) opcionAdmin.style.display = 'none';

                // Forzamos "trabajador" si intenta hackear el DOM
                rolProfesional.value = 'trabajador';
            }

            // Si es superadmin tiene ambas, e incluso podemos mostrar la opción superadmin si quisiéramos
            if (rolActualDelSupervisor === 'superadmin') {
                optSuperAdmin.style.display = 'block';
                document.getElementById('grupo-rol').style.display = 'block';
            }
        }
    }
});

btnNuevo.addEventListener("click", () => {
    panleLista.style.display = "none";
    panelForm.style.display = "block";
});

btnVolver.addEventListener("click", () => {
    panelForm.style.display = "none";
    panleLista.style.display = "block";
});

formProfecional.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nuevoProfesionarl = {
        nombre: nombProfesional.value,
        apellido: apellProfesional.value,
        rut: rutProfesional.value,
        correo: correoProfesional.value,
        profesion: profProfesional.value,
        rol: rolProfesional.value,
        color: colorProfesional.value
    };

    // Validación de seguridad extra: un admin no puede crear otro admin
    if (rolActualDelSupervisor === 'admin' && rolProfesional.value !== 'trabajador') {
        alert("Acceso denegado: Como Administrador solo puedes crear cuentas de Trabajador.");
        return;
    }
    try {
        // Create user in Firebase Auth
        const user = await crearUsuarioAuth(correoProfesional.value, passProfesional.value);
        nuevoProfesionarl.uid = user.uid;

        // Save to Firestore using the new Auth UID
        await guardarProfesional(nuevoProfesionarl, user.uid);

        formProfecional.reset();
        panelForm.style.display = "none";
        panleLista.style.display = "block";
        cargarProfesional();
        alert("profesional registrado con exitó");
    } catch (error) {
        alert("Error al gusrdar el profesional: " + error.message);
    }
});

let listaProfesionales = [];

async function cargarProfesional() {
    listaProfesionales = await obtenerProfesional();
    renderizarTabla(listaProfesionales);
}

function renderizarTabla(profesionales) {
    bodyProfesionales.innerHTML = "";
    profesionales.forEach(p => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
        <td>${p.nombre}</td>
        <td>${p.apellido}</td>
        <td>${p.rut}</td>
        <td>${p.correo}</td>
        <td>${p.profesion}</td>
        <td>
            <button class="btn-restablecer btn-outline" data-email="${p.correo}" style="padding: 0.2rem 0.5rem; font-size: 0.8rem;">Restablecer Clave</button>
            <button class="btn-eliminar btn-outline" data-id="${p.id}" style="padding: 0.2rem 0.5rem; font-size: 0.8rem; background-color:#e74c3c; color:white; border:none;">Eliminar</button>
        </td>
        `;
        bodyProfesionales.appendChild(tr);
    });

    // Agregar listeners a los botones recién creados
    document.querySelectorAll('.btn-eliminar').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            if (confirm('¿Estás seguro de eliminar a este profesional?')) {
                const id = e.target.getAttribute('data-id');
                try {
                    await eliminarProfesional(id);
                    alert("Profesional eliminado correctamente.");
                    cargarProfesional();
                } catch (error) {
                    alert('Error al eliminar: ' + error.message);
                }
            }
        });
    });

    document.querySelectorAll('.btn-restablecer').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const email = e.target.getAttribute('data-email');
            try {
                await restablecerClaveProfesional(email);
                alert(`Se ha enviado un correo a ${email} para restablecer la contraseña.`);
            } catch (error) {
                alert('Error al enviar correo de restablecimiento: ' + error.message);
            }
        });
    });
}

document.addEventListener("DOMContentLoaded", cargarProfesional);