import { auth } from "../firebase/config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js";
import { obtenerUsuario } from "../firebase/db.js";

// Lógica compartida para revisar sesión y cerrar sesión en las vistas protegidas
export function initShared() {
    const userInfo = document.getElementById("user-info");
    const btnLogout = document.getElementById("btn-logout");

    onAuthStateChanged(auth, async (user) => {
        if (user) {
            if (userInfo) userInfo.textContent = user.email;
            
            // Verificamos el rol para esconder pestañas si es necesario
            try {
                const userData = await obtenerUsuario(user.uid);
                if (userData && userData.rol === 'trabajador') {
                    const menuPrincipal = document.getElementById("menu-principal");
                    if (menuPrincipal) {
                        const tabs = menuPrincipal.querySelectorAll('a');
                        tabs.forEach(tab => {
                            const texto = tab.textContent.toLowerCase();
                            // El trabajador NO debería ver Profesional
                            if (texto.includes("profesional")) {
                                tab.style.display = "none";
                            }
                        });
                        menuPrincipal.style.display = "flex";
                    }
                } else {
                    // Para admin y superadmin, o cualquier otro rol no restringido, lo mostramos completo
                    const menuPrincipal = document.getElementById("menu-principal");
                    if (menuPrincipal) menuPrincipal.style.display = "flex";
                }
            } catch (error) {
                console.error("Error obteniendo rol del usuario:", error);
            }
        } else {
            // Redirigir a login si no hay sesión
            window.location.href = "../index.html";
        }
    });

    if (btnLogout) {
        btnLogout.addEventListener("click", async () => {
            await signOut(auth);
            window.location.href = "../index.html";
        });
    }
}
