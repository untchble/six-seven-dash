
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-database.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js";

const firebaseConfig = {
    apiKey: "AIzaSyCbCueNXPnvHSwOVe0P2btI7LMiy5UiiWA",
    authDomain: "six-seven-dash.firebaseapp.com",
    databaseURL: "https://six-seven-dash-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "six-seven-dash",
    storageBucket: "six-seven-dash.firebasestorage.app",
    messagingSenderId: "128068566614",
    appId: "1:128068566614:web:2bf40f7608a04e853505f7"
};

// Запускаем Firebase
export const app = initializeApp(firebaseConfig);

// Подключаем базу данных
export const database = getDatabase(app);

// Подключаем авторизацию
export const auth = getAuth(app);
