const DOMAINS = [
    'utalca.cl',
    'alumnos.utalca.cl',
    'gmail.com', // Para pruebas
    'outlook.com' // Para pruebas
];

// Referencias a elementos del DOM
const loginForm = document.querySelector('form');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const errorMessage = document.querySelector('.error-message');
const demoBtn = document.getElementById('demo-btn');

// Función para validar el dominio del correo
function validateEmailDomain(email) {
    const domain = email.split('@')[1]?.toLowerCase();
    return DOMAINS.includes(domain);
}

function iniciarSesion(usuario) {
    // Nunca guardamos la contraseña en la sesión activa
    const { password, ...sesion } = usuario;
    localStorage.setItem('usuarioActivo', JSON.stringify(sesion));
    window.location.href = 'dashboard.html';
}

// Manejo del evento de envío del formulario
loginForm.addEventListener('submit', function (e) {
    e.preventDefault();

    errorMessage.textContent = '';
    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;

    if (!validateEmailDomain(email)) {
        errorMessage.textContent = 'Solo se permiten correos institucionales @utalca.cl. Por favor, intenta con otro correo.';
        return;
    }

    const usuariosRegistrados = JSON.parse(localStorage.getItem('usuarios')) || [];
    const usuarioEncontrado = usuariosRegistrados.find(u => u.email === email && u.password === password);

    if (!usuarioEncontrado) {
        errorMessage.textContent = 'Correo o contraseña incorrectos. Por favor, intenta de nuevo.';
        return;
    }

    iniciarSesion(usuarioEncontrado);
});

// ===== MODO DEMO =====
// Permite probar la app sin registrarse, con reservas de ejemplo en la semana actual.
function fechaISO(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function crearReservasDemo() {
    const hoy = new Date();
    const lunes = new Date(hoy);
    const dia = hoy.getDay();
    lunes.setDate(hoy.getDate() + (dia === 0 ? -6 : 1 - dia));

    const plantilla = [
        // [díaDesdeLunes, sala, inicio, fin, motivo]
        [0, 1, '09:00', '11:00', 'Estudio grupal Cálculo'],
        [0, 4, '15:00', '17:00', 'Reunión proyecto de título'],
        [1, 2, '10:00', '12:00', 'Repaso certamen'],
        [1, 5, '14:00', '16:00', 'Ensayo presentación'],
        [2, 3, '08:00', '10:00', 'Tutoría Programación'],
        [2, 6, '16:00', '18:00', 'Taller de diseño UX'],
        [3, 1, '11:00', '13:00', 'Grupo de estudio Física'],
        [3, 4, '18:00', '20:00', 'Preparación hackathon'],
        [4, 2, '09:00', '12:00', 'Estudio individual'],
        [4, 5, '13:00', '15:00', 'Reunión centro de alumnos']
    ];

    return plantilla.map(([offset, id_sala, hora_inicio, hora_fin, motivo], i) => {
        const f = new Date(lunes);
        f.setDate(lunes.getDate() + offset);
        return { id_reserva: Date.now() + i, id_sala, fecha: fechaISO(f), hora_inicio, hora_fin, motivo };
    });
}

if (demoBtn) {
    demoBtn.addEventListener('click', () => {
        const demo = { rut: '11111111-1', nombre: 'Usuario Demo', rol: 'Estudiante', email: 'demo@utalca.cl' };
        localStorage.setItem('misReservas', JSON.stringify(crearReservasDemo()));
        iniciarSesion(demo);
    });
}
