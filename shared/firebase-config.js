// Shared Firebase Configuration
// Both index.html and admin.html use the same Firebase project.

const firebaseConfig = {
    apiKey: "AIzaSyBQhAPr84ML-TD5hMV6vb3f_k1ywJnOH78",
    authDomain: "the-forex-room.firebaseapp.com",
    projectId: "the-forex-room",
    storageBucket: "the-forex-room.firebasestorage.app",
    messagingSenderId: "880145153069",
    appId: "1:880145153069:web:ac4ce3d2e5b21dfa860ca4",
    measurementId: "G-Q80M6KB90C"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();
const ADMIN_UID = "t0XAOmRtUNU3hj1z1GjWK2kE7ei1";
