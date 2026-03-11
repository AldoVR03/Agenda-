import { auth } from "../firebase/config.js";
import { signInWithEmailAndPassword, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js";

const formLogin = document.getElementById("form-login");
const loginError = document.getElementById("login-error");

onAuthStateChanged(auth, (user) => {
    if (user) {
        window.location.href = "views/agenda.html";
    }
});

formLogin.addEventListener("submit", async (e) => {
    e.preventDefault();
    loginError.style.display = "none";
    let email = document.getElementById("login-email").value;
    let pass = document.getElementById("login-pass").value;

    try {
        await signInWithEmailAndPassword(auth, email, pass);
    } catch (error) {
        loginError.textContent = "Error de autenticación. Verifique credenciales: " + error.message;
        loginError.style.display = "block";
    }
});
