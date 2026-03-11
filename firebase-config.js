// Importar las funciones necesarias de los SDKs de Firebase (v9 modular)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js";

// TODO: REEMPLAZA ESTE OBJETO CON LA CONFIGURACIÓN REAL DE TU PROYECTO FIREBASE
// Para obtenerlo:
// 1. Ve a la consola de Firebase (console.firebase.google.com)
// 2. Crea un proyecto web
// 3. Copia el objeto firebaseConfig que te entregan y pégalo aquí
const firebaseConfig = {
  apiKey: "AIzaSyDmrtl1dwN9u-wMe_EIAOuN0ytaRu1BesY",
  authDomain: "agenda-efa2c.firebaseapp.com",
  projectId: "agenda-efa2c",
  storageBucket: "agenda-efa2c.firebasestorage.app",
  messagingSenderId: "740129162807",
  appId: "1:740129162807:web:3cf31be0864e7dd66021b2"
};
// Inicializar Firebase
const app = initializeApp(firebaseConfig);

// Inicializar y exportar los servicios: Autenticación y Base de Datos (Firestore)
export const auth = getAuth(app);
export const db = getFirestore(app);
