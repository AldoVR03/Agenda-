import { db, auth, firebaseConfig } from "./config.js";
import { collection, addDoc, getDocs, getDoc, setDoc, query, where, onSnapshot, doc, updateDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js";
import { createUserWithEmailAndPassword, getAuth, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js";

// Instancia secundaria para registrar usuarios sin perder la sesión actual del administrador
const secondaryApp = initializeApp(firebaseConfig, "SecondaryApp");
const secondaryAuth = getAuth(secondaryApp);

export async function guardarPaciente(paciente) {
    return await addDoc(collection(db, "pacientes"), paciente);
}

export async function obtenerPacientes() {
    const querySnapshot = await getDocs(collection(db, "pacientes"));
    let lista = [];
    querySnapshot.forEach((doc) => {
        const data = doc.data();
        data.id = doc.id;
        lista.push(data);
    });
    return lista;
}

export async function eliminarPaciente(id) {
    const pacienteRef = doc(db, "pacientes", id);
    return await deleteDoc(pacienteRef);
}

// En db.js
export async function guardarCita(cita) {
    try {
        return await addDoc(collection(db, "citas"), cita);
    } catch (error) {
        console.error("Error al guardar la cita:", error);
        throw error;
    }
}

export async function actualizarCita(id, nuevosDatos) {
    const citaRef = doc(db, "citas", id);
    return await updateDoc(citaRef, nuevosDatos);
}

export async function eliminarCita(id) {
    const citaRef = doc(db, "citas", id);
    return await deleteDoc(citaRef);
}

export async function obtenerCitasPorFiltro(campo, valor) {
    const q = query(collection(db, "citas"), where(campo, "==", valor));
    const snap = await getDocs(q);
    return snap.docs.map(d => {
        const data = d.data();
        data.id = d.id;
        return data;
    });
}

export async function obtenerCitasPorDiaHora(dia, hora) {
    const q = query(collection(db, "citas"), where("dia", "==", dia), where("hora", "==", hora));
    const snap = await getDocs(q);
    return snap.docs.map(d => {
        const data = d.data();
        data.id = d.id;
        return data;
    });
}

export function escucharCitasRealtime(callback) {
    return onSnapshot(collection(db, "citas"), (snapshot) => {
        let citas = [];
        snapshot.forEach((docSnap) => {
            const data = docSnap.data();
            data.id = docSnap.id;
            citas.push(data);
        });
        callback(citas);
    });
}

export async function guardarProfesional(profesional, uid) {
    if (uid) {
        await setDoc(doc(db, "profesionales", uid), profesional);
        return uid;
    } else {
        return await addDoc(collection(db, "profesionales"), profesional);
    }
}

export async function crearUsuarioAuth(email, password) {
    const userCredential = await createUserWithEmailAndPassword(secondaryAuth, email, password);
    // IMPORTANTE: Al usar secondaryAuth, la sesión principal en "auth" no se cierra.
    // Cerramos la sesión en la instancia secundaria para mantenerla limpia.
    await secondaryAuth.signOut();
    return userCredential.user;
}

export async function obtenerUsuario(uid) {
    const docRef = doc(db, "profesionales", uid);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        const data = docSnap.data();
        data.id = docSnap.id;
        return data;
    }
    return null;
}

export async function obtenerProfesional() {
    const querySnapshot = await getDocs(collection(db, "profesionales"));
    let list = [];
    querySnapshot.forEach((doc) => {
        const data = doc.data();
        data.id = doc.id;
        list.push(data);
    });
    return list;
}

export async function eliminarProfesional(id) {
    const profesionalRef = doc(db, "profesionales", id);
    return await deleteDoc(profesionalRef);
}

export async function restablecerClaveProfesional(email) {
    return await sendPasswordResetEmail(auth, email);
}

export async function obtenerPacientePorRut(rut) {
    const q = query(collection(db, "pacientes"), where("rut", "==", rut));
    const snapshot = await getDocs(q);
    if (snapshot.empty) return null;
    const doc = snapshot.docs[0];
    return { id: doc.id, ...doc.data() };
}

export async function obtenerCitasPorDiaProfesional(fecha, profesionalId) {
    const q = query(collection(db, "citas"), where("dia", "==", fecha), where("profesionalId", "==", profesionalId));
    const snapshot = await getDocs(q);
    let lista = [];
    snapshot.forEach(doc => {
        lista.push({ id: doc.id, ...doc.data() });
    });
    return lista;
}

export async function guardarSolicitudExterna(solicitud) {
    try {
        const docRef = await addDoc(collection(db, "solicitudes_externas"), solicitud);
        return docRef.id;
    } catch (error) {
        console.error("Error al guardar solicitud externa:", error);
        throw error;
    }
}