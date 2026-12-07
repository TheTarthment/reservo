// 1. BASE DE DATOS SIMULADA 
const salas = [
    { id_sala: 1, nombre: "Sala de Estudio 1", ubicacion: "FEN - Primer Piso" },
    { id_sala: 2, nombre: "Sala de Estudio 2", ubicacion: "FEN - Primer Piso" },
    { id_sala: 3, nombre: "Sala de Estudio 3", ubicacion: "FEN - Primer Piso" },
    { id_sala: 4, nombre: "Arrayán 1", ubicacion: "Salas Arrayán" },
    { id_sala: 5, nombre: "Arrayán 2", ubicacion: "Salas Arrayán" },
    { id_sala: 6, nombre: "Arrayán 3", ubicacion: "Salas Arrayán" }
];

// Variables de estado global
let vistaActual = 'mes';
let fechaActual = new Date();
let mesActual = fechaActual.getMonth() + 1; 
let anoActual = fechaActual.getFullYear();
let diaSeleccionado = 1; 
let fechaReferenciaSemana = new Date();

const nombreMeses = ["", "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

// Horario de atención de las salas (horas enteras que se dibujan en las grillas)
const HORA_APERTURA = 7;
const HORA_CIERRE = 23;

// Escapa texto ingresado por el usuario antes de insertarlo como HTML
function escaparHTML(texto) {
    const div = document.createElement('div');
    div.textContent = texto ?? '';
    return div.innerHTML;
}

function aDecimal(hora) {
    const [h, m] = hora.split(':').map(Number);
    return h + (m / 60);
}

function fechaISO(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function hoyISO() {
    return fechaISO(new Date());
}

// Salas ocultas con el filtro del sidebar (se recuerda entre visitas)
let salasOcultas = new Set();
try { salasOcultas = new Set(JSON.parse(localStorage.getItem('salasOcultas')) || []); } catch (e) { salasOcultas = new Set(); }

const diasLargos = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

function leerReservas() {
    try { return JSON.parse(localStorage.getItem('misReservas')) || []; } catch (e) { return []; }
}

function desdeISO(fecha) {
    const [a, m, d] = fecha.split('-').map(Number);
    return new Date(a, m - 1, d);
}

function lunesDe(fecha) {
    const l = new Date(fecha);
    const d = l.getDay();
    l.setDate(l.getDate() + (d === 0 ? -6 : 1 - d));
    return l;
}

// Una reserva ocupa la hora h si empieza antes de h+1 y termina después de h
function ocupaHora(reserva, h) {
    return aDecimal(reserva.hora_inicio) < h + 1 && aDecimal(reserva.hora_fin) > h;
}

// 2. INICIALIZACIÓN 
document.addEventListener('DOMContentLoaded', () => {
    const usuarioActivo = JSON.parse(localStorage.getItem('usuarioActivo'));
    if (!usuarioActivo) {
        // Si no hay sesión, redirige al login
        window.location.href = 'index.html'; 
        return;
    }

    // Recuperar el tema elegido la última vez
    const temaOscuro = localStorage.getItem('tema') === 'oscuro';
    document.body.classList.toggle('dark-mode', temaOscuro);
    document.getElementById('theme-toggle').checked = temaOscuro;

    // Insertar datos del usuario en la interfaz (Sidebar)
    document.getElementById('user-name-display').innerText = usuarioActivo.nombre;
    document.getElementById('user-role-display').innerText = usuarioActivo.rol;
    document.getElementById('user-avatar-text').innerText = usuarioActivo.nombre.charAt(0).toUpperCase();

    configurarSidebar();
    configurarSelectoresVista();
    renderizarEcosistema();
});

// 3. CONFIGURACIÓN DE INTERFAZ
function configurarSidebar() {
    const listaSalas = document.getElementById('lista-salas-sidebar');
    const selectSalas = document.getElementById('sala-select');
    
    salas.forEach((sala, index) => {
        listaSalas.innerHTML += `
            <li data-sala="${sala.id_sala}" class="${salasOcultas.has(sala.id_sala) ? 'sala-off' : ''}" title="Mostrar u ocultar ${sala.nombre}" style="display: flex; align-items: center; gap: 10px;">
                <div class="sala-color-indicator color-${(index % 6) + 1}"></div>
                <div style="display: flex; flex-direction: column;">
                    <span style="font-weight: 500; font-size: 0.9rem;">${sala.nombre}</span>
                    <span style="font-size: 0.75rem; color: var(--text-color-secondary);"><i class="fa-solid fa-location-dot"></i> ${sala.ubicacion}</span>
                </div>
            </li>
        `;
        selectSalas.innerHTML += `<option value="${sala.id_sala}">${sala.nombre}</option>`;
    });

    listaSalas.addEventListener('click', (e) => {
        const li = e.target.closest('li[data-sala]');
        if (!li) return;
        const id = Number(li.dataset.sala);
        if (salasOcultas.has(id)) salasOcultas.delete(id); else salasOcultas.add(id);
        li.classList.toggle('sala-off', salasOcultas.has(id));
        localStorage.setItem('salasOcultas', JSON.stringify([...salasOcultas]));
        renderizarEcosistema();
    });
}

function configurarSelectoresVista() {
    const botones = document.querySelectorAll('.btn-vista');
    
    // Listener para cambiar entre las diferentes vistas del mes
    botones.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const boton = e.currentTarget;
            botones.forEach(b => b.classList.remove('active'));
            boton.classList.add('active');
            
            document.querySelectorAll('.sub-vista').forEach(v => v.style.display = 'none');
            document.querySelector('.nav-fechas').classList.toggle('modo-agenda', boton.id === 'vista-agenda');
            
            if (boton.id === 'vista-agenda') {
                vistaActual = 'agenda';
                document.getElementById('contenedor-vista-agenda').style.display = 'block';
            } else if (boton.id === 'vista-mes') {
                vistaActual = 'mes';
                document.getElementById('contenedor-vista-mes').style.display = 'block';
            } else if (boton.id === 'vista-semana') {
                vistaActual = 'semana';
                document.getElementById('contenedor-vista-semana').style.display = 'block';
            } else if (boton.id === 'vista-dia') {
                vistaActual = 'dia';
                document.getElementById('contenedor-vista-dia').style.display = 'block';
            }
            renderizarEcosistema();
        });
    });
}

// 4. RENDERIZADO DEL CALENDARIO REAL 
function obtenerDiasDelMes(ano, mes) {
    // Retorna la cantidad exacta de días del mes considerando años bisiestos
    return new Date(ano, mes, 0).getDate();
}

// Llama a la función de renderizado según la vista específica 
function renderizarEcosistema() {
    const todas = leerReservas();
    const reservas = todas.filter(r => !salasOcultas.has(r.id_sala));
    const tituloCalendario = document.getElementById('mes-actual');

    renderizarResumen(todas);

    if (vistaActual === 'agenda') {
        tituloCalendario.innerText = 'Próximas reservas';
        renderizarAgenda(reservas);
        return;
    }
    
    // Extraemos los datos para el título directamente de la fecha referencia
    const mesNombre = nombreMeses[fechaReferenciaSemana.getMonth() + 1];
    const anio = fechaReferenciaSemana.getFullYear();

    if (vistaActual === 'mes') {
        tituloCalendario.innerText = `${mesNombre} ${anio}`;
        renderizarMes(reservas, fechaReferenciaSemana); // Pasamos la fecha
    } else if (vistaActual === 'semana') {
        // Cálculo del Lunes para el título
        const temp = new Date(fechaReferenciaSemana);
        const day = temp.getDay();
        const diff = (day === 0 ? -6 : 1 - day);
        temp.setDate(temp.getDate() + diff);
        tituloCalendario.innerText = `Semana del ${temp.getDate()} de ${nombreMeses[temp.getMonth() + 1]}`;
        
        renderizarSemana(reservas, fechaReferenciaSemana); // Pasamos la fecha
    } else if (vistaActual === 'dia') {
        tituloCalendario.innerText = `${fechaReferenciaSemana.getDate()} de ${mesNombre} ${anio}`;
        renderizarDia(reservas, fechaReferenciaSemana); // Pasamos la fecha
    }
}

// VISTA MENSUAL
function renderizarMes(reservas) {
    const grid = document.getElementById('calendario-grid');
    grid.innerHTML = ''; 

    // Usamos SIEMPRE fechaReferenciaSemana para obtener el mes y año
    const mes = fechaReferenciaSemana.getMonth(); 
    const ano = fechaReferenciaSemana.getFullYear();
    const mesStr = (mes + 1).toString().padStart(2, '0');

    const hoy = new Date();
    const hoyStr = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;

    // 1. Cálculos de Calendario Real
    const diasDelMes = new Date(ano, mes + 1, 0).getDate();
    
    // Obtenemos en qué día de la semana cae el día 1 
    let primerDiaSemana = new Date(ano, mes, 1).getDay();
    // Ajustamos para que Lunes sea 0 y Domingo sea 6
    primerDiaSemana = primerDiaSemana === 0 ? 6 : primerDiaSemana - 1;

    // 2. Dibujar las cajas vacías
    for (let i = 0; i < primerDiaSemana; i++) {
        const divVacio = document.createElement('div');
        divVacio.style.border = 'none';
        divVacio.style.background = 'transparent';
        divVacio.style.cursor = 'default';
        grid.appendChild(divVacio);
    }

    // 3. Dibujar los días reales
    for (let dia = 1; dia <= diasDelMes; dia++) {
        const divDia = document.createElement('div');
        divDia.className = 'calendar-day';
        
        const diaTexto = dia.toString().padStart(2, '0');
        const fechaComprobar = `${ano}-${mesStr}-${diaTexto}`;
        
        const esPasado = fechaComprobar < hoyStr;
        if (fechaComprobar === hoyStr) {
            divDia.classList.add('today');
        }
        if (esPasado) {
            divDia.classList.add('past-day');
        }

        divDia.innerHTML = `<div class="day-number">${dia}</div>`;

        const reservasDelDia = reservas
            .filter(r => r.fecha === fechaComprobar)
            .sort((a, b) => a.hora_inicio.localeCompare(b.hora_inicio));

        reservasDelDia.forEach(res => {
            const salaReserva = salas.find(s => s.id_sala == res.id_sala);
            divDia.innerHTML += `
                <div class="booking-item color-${res.id_sala}" onclick="abrirDetalleReserva(${res.id_reserva}, event)" title="${escaparHTML(res.motivo)}" style="padding: 4px 8px; margin-top: 4px; border-radius: 6px; font-size: 0.75rem; box-sizing: border-box; width: 100%; cursor: pointer;">
                    <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: block;">
                        <strong>${res.hora_inicio}</strong> - ${salaReserva ? salaReserva.nombre : 'Sala'}
                    </span>
                </div>
            `;
        });

        if (!esPasado) {
            divDia.addEventListener('click', () => abrirModalReserva(fechaComprobar));
        }
        grid.appendChild(divDia);
    }
}

// VISTA SEMANAL
// Cada celda muestra todas las reservas (de cualquier sala) que ocupan esa hora.
function renderizarSemana(reservas) {
    const thead = document.getElementById('cabecera-semana');
    const tbody = document.getElementById('grid-semana-body');
    if (!thead || !tbody) return;

    thead.innerHTML = '<th style="width: 80px;">Hora</th>';
    const diasNombres = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

    // Lunes de la semana de referencia
    const lunesSemana = new Date(fechaReferenciaSemana);
    const day = lunesSemana.getDay();
    lunesSemana.setDate(lunesSemana.getDate() + (day === 0 ? -6 : 1 - day));

    const fechasSemana = [];
    for (let i = 0; i < 7; i++) {
        const fechaCol = new Date(lunesSemana);
        fechaCol.setDate(lunesSemana.getDate() + i);
        fechasSemana.push(fechaISO(fechaCol));
        const esHoy = fechasSemana[i] === hoyISO();
        thead.innerHTML += `<th style="border: 1px solid var(--border-color);${esHoy ? ' color: var(--primary-color);' : ''}">${diasNombres[i]} ${String(fechaCol.getDate()).padStart(2, '0')}</th>`;
    }

    tbody.innerHTML = '';
    const hoy = hoyISO();

    for (let h = HORA_APERTURA; h < HORA_CIERRE; h++) {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td style="border: 1px solid var(--border-color); text-align: center;"><strong>${h}:00</strong></td>`;

        fechasSemana.forEach(fechaStr => {
            const enCelda = reservas
                .filter(r => r.fecha === fechaStr && ocupaHora(r, h))
                .sort((a, b) => a.id_sala - b.id_sala);
            const esPasado = fechaStr < hoy;

            const chips = enCelda.map(r => {
                const sala = salas.find(s => s.id_sala === r.id_sala);
                return `<span class="week-chip color-${r.id_sala}" title="${escaparHTML(r.motivo)}" onclick="abrirDetalleReserva(${r.id_reserva}, event)">${sala ? sala.nombre : 'Reservado'}</span>`;
            }).join('');

            const accion = esPasado ? '' : `onclick="abrirModalReserva('${fechaStr}')"`;
            tr.innerHTML += `<td ${accion} class="${esPasado ? 'past-cell' : ''}" style="cursor: pointer; border: 1px solid var(--border-color); padding: 4px; vertical-align: top;">${chips}</td>`;
        });
        tbody.appendChild(tr);
    }
}

// VISTA DIARIA (Detalle por Salas)
function renderizarDia(reservas) {
    const cabecera = document.getElementById('cabecera-salas-dia');
    const tbody = document.getElementById('grid-dia-body');

    cabecera.innerHTML = '<th style="width: 80px;">Hora</th>';
    salas.forEach(s => cabecera.innerHTML += `<th style="border: 1px solid var(--border-color);">${s.nombre}</th>`);

    tbody.innerHTML = '';

    const fechaFijaDia = fechaISO(fechaReferenciaSemana);
    const esPasado = fechaFijaDia < hoyISO();
    const skipCells = Array(salas.length).fill(0);

    for (let h = HORA_APERTURA; h < HORA_CIERRE; h++) {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td style="border: 1px solid var(--border-color); text-align: center;"><strong>${h}:00</strong></td>`;

        salas.forEach((sala, index) => {
            if (skipCells[index] > 0) {
                skipCells[index]--;
                return;
            }

            // Reserva de esta sala que empieza dentro de esta hora
            const reserva = reservas.find(r => r.fecha === fechaFijaDia && r.id_sala === sala.id_sala && Math.floor(aDecimal(r.hora_inicio)) === h);

            if (reserva) {
                // Filas que ocupa, contando horas parciales (ej. 9:30–11:00 ocupa 9 y 10)
                const fin = Math.min(Math.ceil(aDecimal(reserva.hora_fin)), HORA_CIERRE);
                const duracion = Math.max(1, fin - h);
                skipCells[index] = duracion - 1;

                tr.innerHTML += `
                    <td rowspan="${duracion}" onclick="abrirDetalleReserva(${reserva.id_reserva}, event)" class="color-${reserva.id_sala}" style="cursor: pointer; border: 1px solid var(--border-color); color: var(--text-color-primary); padding: 5px; font-size: 0.8rem; box-shadow: inset 4px 0 0 rgba(0,0,0,0.2); vertical-align: top;">
                        <strong style="display: block; margin-bottom: 4px;">${reserva.hora_inicio}–${reserva.hora_fin}</strong>${escaparHTML(reserva.motivo)}
                    </td>
                `;
            } else {
                const accion = esPasado ? '' : `onclick="abrirModalReserva('${fechaFijaDia}', ${sala.id_sala}, '${String(h).padStart(2, '0')}:00')"`;
                tr.innerHTML += `<td ${accion} class="${esPasado ? 'past-cell' : ''}" style="cursor: pointer; border: 1px solid var(--border-color); transition: background 0.2s;"></td>`;
            }
        });
        tbody.appendChild(tr);
    }
}

// RESUMEN (tarjetas superiores): siempre sobre la semana actual y todas las salas
function renderizarResumen(todas) {
    const lunes = lunesDe(new Date());
    const domingo = new Date(lunes); domingo.setDate(lunes.getDate() + 6);
    const desde = fechaISO(lunes), hasta = fechaISO(domingo);
    const semana = todas.filter(r => r.fecha >= desde && r.fecha <= hasta);

    const horas = semana.reduce((t, r) => t + (aDecimal(r.hora_fin) - aDecimal(r.hora_inicio)), 0);
    const conteo = {};
    semana.forEach(r => conteo[r.id_sala] = (conteo[r.id_sala] || 0) + 1);
    const top = Object.entries(conteo).sort((a, b) => b[1] - a[1])[0];
    const salaTop = top ? salas.find(s => s.id_sala === Number(top[0])) : null;

    const ahora = new Date();
    const hoy = fechaISO(ahora);
    const horaAhora = ahora.getHours() + ahora.getMinutes() / 60;
    const proxima = todas
        .filter(r => r.fecha > hoy || (r.fecha === hoy && aDecimal(r.hora_fin) > horaAhora))
        .sort((a, b) => (a.fecha + a.hora_inicio).localeCompare(b.fecha + b.hora_inicio))[0];

    document.getElementById('stat-semana').innerText = semana.length;
    document.getElementById('stat-horas').innerText = `${Number(horas.toFixed(1))} h`;
    document.getElementById('stat-sala').innerText = salaTop ? salaTop.nombre : '—';
    if (proxima) {
        const d = desdeISO(proxima.fecha);
        const dia = proxima.fecha === hoy ? 'Hoy' : `${diasLargos[d.getDay()].slice(0, 3)} ${d.getDate()}`;
        document.getElementById('stat-proxima').innerText = `${dia} · ${proxima.hora_inicio}`;
    } else {
        document.getElementById('stat-proxima').innerText = '—';
    }
}

// VISTA AGENDA: lista de las próximas reservas agrupadas por día
function renderizarAgenda(reservas) {
    const cont = document.getElementById('agenda-lista');
    const hoy = hoyISO();
    const proximas = reservas
        .filter(r => r.fecha >= hoy)
        .sort((a, b) => (a.fecha + a.hora_inicio).localeCompare(b.fecha + b.hora_inicio));

    if (proximas.length === 0) {
        cont.innerHTML = `<div class="agenda-vacia"><i class="fa-regular fa-calendar"></i><p>No tienes reservas próximas${salasOcultas.size ? ' en las salas visibles' : ''}.</p></div>`;
        return;
    }

    const porDia = {};
    proximas.forEach(r => (porDia[r.fecha] = porDia[r.fecha] || []).push(r));

    cont.innerHTML = Object.entries(porDia).map(([fecha, lista]) => {
        const d = desdeISO(fecha);
        const etiqueta = fecha === hoy ? `Hoy · ${d.getDate()} de ${nombreMeses[d.getMonth() + 1]}` : `${diasLargos[d.getDay()]} ${d.getDate()} de ${nombreMeses[d.getMonth() + 1]}`;
        const items = lista.map(r => {
            const sala = salas.find(s => s.id_sala === r.id_sala);
            return `
                <div class="agenda-item" onclick="abrirDetalleReserva(${r.id_reserva}, event)">
                    <div class="agenda-hora">${r.hora_inicio}<small>hasta ${r.hora_fin}</small></div>
                    <div>
                        <div class="agenda-motivo">${escaparHTML(r.motivo)}</div>
                        <div class="agenda-sala"><span class="sala-color-indicator color-${r.id_sala}"></span>${sala ? sala.nombre + ' · ' + sala.ubicacion : 'Sala'}</div>
                    </div>
                    <button class="agenda-ics" title="Agregar a mi calendario" aria-label="Agregar a mi calendario" onclick="event.stopPropagation(); descargarICS(${r.id_reserva})"><i class="fa-regular fa-calendar-plus"></i></button>
                </div>`;
        }).join('');
        return `<div class="agenda-dia ${fecha === hoy ? 'es-hoy' : ''}"><h4>${etiqueta}</h4>${items}</div>`;
    }).join('');
}

// EXPORTAR A CALENDARIO (.ics compatible con Google Calendar, Outlook y Apple)
window.descargarICS = function(idReserva) {
    const r = leerReservas().find(x => x.id_reserva === idReserva);
    if (!r) return;
    const sala = salas.find(s => s.id_sala === r.id_sala);
    const f = r.fecha.replace(/-/g, '');
    const h = t => t.replace(':', '') + '00';
    const limpiar = t => String(t).replace(/[\\,;]/g, m => '\\' + m).replace(/\n/g, ' ');
    const ahora = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const ics = [
        'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Reservo//ES', 'CALSCALE:GREGORIAN',
        'BEGIN:VEVENT',
        `UID:${r.id_reserva}@reservo`,
        `DTSTAMP:${ahora}`,
        `DTSTART:${f}T${h(r.hora_inicio)}`,
        `DTEND:${f}T${h(r.hora_fin)}`,
        `SUMMARY:${limpiar(r.motivo)}`,
        `LOCATION:${limpiar(sala ? sala.nombre + ' - ' + sala.ubicacion : '')}`,
        'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `reserva-${r.fecha}-${r.hora_inicio.replace(':', '')}.ics`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// 5. LÓGICA DEL FORMULARIO Y MODALES
const modal = document.getElementById('modal-reserva');
const formReserva = document.getElementById('form-reserva');
const inputFecha = document.getElementById('fecha-reserva');
const toast = document.getElementById('notification-toast');
const toastText = document.getElementById('notification-text');

// Referencias a los botones con los nuevos IDs
const saveBtn = document.getElementById('save-btn');
const deleteBtn = document.getElementById('delete-btn');
const cancelBtn = document.getElementById('cancel-btn');
const icsBtn = document.getElementById('ics-btn');

let reservaActivaId = null;

const modalTitulo = modal.querySelector('h3');

// Para crear una reserva nueva (sala y hora opcionales: vienen de la vista diaria)
function abrirModalReserva(fecha, idSala, horaInicio) {
    reservaActivaId = null;
    formReserva.reset();
    inputFecha.value = fecha;
    modalTitulo.innerText = 'Nueva Reserva';

    if (idSala) document.getElementById('sala-select').value = idSala;
    if (horaInicio) {
        document.getElementById('hora-inicio').value = horaInicio;
        const fin = Math.min(parseInt(horaInicio) + 1, HORA_CIERRE);
        document.getElementById('hora-fin').value = `${String(fin).padStart(2, '0')}:00`;
    }

    // Mostramos Guardar, ocultamos Eliminar
    if (saveBtn) {
        saveBtn.style.display = 'inline-block';
        saveBtn.innerText = 'Guardar';
    }
    if (deleteBtn) deleteBtn.style.display = 'none';
    if (icsBtn) icsBtn.style.display = 'none';

    modal.style.display = 'flex';
}

// Para VER/MODIFICAR/ELIMINAR una reserva existente
window.abrirDetalleReserva = function(idReserva, event) {
    event.stopPropagation(); // Evita que el clic traspase y abra una reserva nueva
    
    const reservas = JSON.parse(localStorage.getItem('misReservas')) || [];
    const reserva = reservas.find(r => r.id_reserva === idReserva);
    
    if (reserva) {
        reservaActivaId = idReserva;
        modalTitulo.innerText = 'Detalle de Reserva';

        // Llenamos los campos con los datos existentes
        inputFecha.value = reserva.fecha;
        document.getElementById('sala-select').value = reserva.id_sala;
        document.getElementById('hora-inicio').value = reserva.hora_inicio;
        document.getElementById('hora-fin').value = reserva.hora_fin;
        document.getElementById('motivo').value = reserva.motivo;

        // Mostramos Guardar (como Actualizar) y mostramos Eliminar
        if (saveBtn) {
            saveBtn.style.display = 'inline-block';
            saveBtn.innerText = 'Actualizar';
        }
        if (deleteBtn) deleteBtn.style.display = 'inline-block';
        if (icsBtn) icsBtn.style.display = 'inline-block';
        
        modal.style.display = 'flex';
    }
};

// Evento para cerrar el modal (Global, para que no se dupliquen listeners)
if (cancelBtn) {
    cancelBtn.addEventListener('click', () => {
        modal.style.display = 'none';
    });
}

// Lógica para GUARDAR o ACTUALIZAR
formReserva.addEventListener('submit', (e) => {
    e.preventDefault(); 

    // Recolectamos datos del formulario
    const id_sala = parseInt(document.getElementById('sala-select').value);
    const fecha = document.getElementById('fecha-reserva').value;
    const hora_inicio = document.getElementById('hora-inicio').value;
    const hora_fin = document.getElementById('hora-fin').value;
    const motivo = document.getElementById('motivo').value.trim();

    const decimalInicio = aDecimal(hora_inicio);
    const decimalFin = aDecimal(hora_fin);

    if (!motivo) {
        alert('Escribe el motivo de la reserva.');
        return;
    }

    if (fecha < hoyISO()) {
        alert('No se pueden hacer reservas en fechas pasadas.');
        return;
    }

    if (decimalInicio >= decimalFin) {
        alert('La hora de inicio debe ser anterior a la hora de fin.');
        return;
    }

    if (decimalInicio < 7 || decimalFin > 23) {
        alert('Las reservas deben estar entre las 07:00 y las 23:00 horas.');
        return;
    }
    
    if (decimalFin - decimalInicio > 4) {
        alert('No se pueden reservar más de 4 horas consecutivas.');
        return;
    }

    const ahora = new Date();
    const hoyStr = `${ahora.getFullYear()}-${(ahora.getMonth() + 1).toString().padStart(2, '0')}-${ahora.getDate().toString().padStart(2, '0')}`;
    
    if (fecha === hoyStr) {
        const horaActualDecimal = ahora.getHours() + (ahora.getMinutes() / 60);
        if (decimalInicio < horaActualDecimal) {
            alert('No se pueden hacer reservas para horas pasadas del día actual.');
            return;
        }
    }

    let reservas = JSON.parse(localStorage.getItem('misReservas')) || [];

    // Evitar choques: la misma sala no puede tener dos reservas que se traslapen
    const choque = reservas.find(r =>
        r.id_reserva !== reservaActivaId &&
        r.id_sala === id_sala &&
        r.fecha === fecha &&
        aDecimal(r.hora_inicio) < decimalFin &&
        aDecimal(r.hora_fin) > decimalInicio
    );
    if (choque) {
        alert(`Esa sala ya está reservada de ${choque.hora_inicio} a ${choque.hora_fin}. Elige otro horario u otra sala.`);
        return;
    }

    const selectSalas = document.getElementById('sala-select');
    const nombreSalaVisual = selectSalas.options[selectSalas.selectedIndex].text;

    if (reservaActivaId) {
        // ACTUALIZAR reserva existente
        const index = reservas.findIndex(r => r.id_reserva === reservaActivaId);
        if (index !== -1) {
            reservas[index] = {
                id_reserva: reservaActivaId, 
                id_sala, fecha, hora_inicio, hora_fin, motivo
            };
            toastText.innerText = `Reserva en ${nombreSalaVisual} actualizada correctamente.`;
        }
    } else {
        // CREAR nueva reserva
        const nuevaReserva = {
            id_reserva: Date.now(), 
            id_sala, fecha, hora_inicio, hora_fin, motivo
        };
        reservas.push(nuevaReserva);
        toastText.innerText = `Reserva confirmada en ${nombreSalaVisual} a las ${hora_inicio} hrs.`;
    }

    // Guardamos y actualizamos la interfaz
    localStorage.setItem('misReservas', JSON.stringify(reservas));
    modal.style.display = 'none';
    renderizarEcosistema();
    
    toast.classList.add('show');
    setTimeout(() => { toast.classList.remove('show'); }, 4000);

    formReserva.reset(); 
});

if (icsBtn) {
    icsBtn.addEventListener('click', () => reservaActivaId && descargarICS(reservaActivaId));
}

// Cerrar el modal con Escape o clic fuera
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') modal.style.display = 'none'; });
modal.addEventListener('click', (e) => { if (e.target === modal) modal.style.display = 'none'; });

// 6. ELIMINAR RESERVAS
if (deleteBtn) {
    deleteBtn.addEventListener('click', () => {
        if (reservaActivaId && confirm('¿Estás seguro de que deseas eliminar esta reserva?')) {
            let reservas = JSON.parse(localStorage.getItem('misReservas')) || [];
            reservas = reservas.filter(r => r.id_reserva !== reservaActivaId);
            localStorage.setItem('misReservas', JSON.stringify(reservas));
            
            modal.style.display = 'none';
            renderizarEcosistema();
            
            toastText.innerText = `Reserva eliminada correctamente.`;
            toast.classList.add('show');
            setTimeout(() => { toast.classList.remove('show'); }, 4000);
        }
    });
}
// 7. UTILIDADES EXTRA
document.getElementById('btn-logout').addEventListener('click', () => {
    localStorage.removeItem('usuarioActivo');
    window.location.href = 'index.html';
});

document.getElementById('theme-toggle').addEventListener('change', (e) => {
    document.body.classList.toggle('dark-mode', e.target.checked);
    localStorage.setItem('tema', e.target.checked ? 'oscuro' : 'claro');
});

// 8. NAVEGACIÓN INTELIGENTE (MES, SEMANA, DÍA)
document.getElementById('btn-hoy').addEventListener('click', () => {
    fechaReferenciaSemana = new Date();
    renderizarEcosistema();
});

document.getElementById('btn-anterior').addEventListener('click', () => {
    if (vistaActual === 'semana') {
        fechaReferenciaSemana.setDate(fechaReferenciaSemana.getDate() - 7);
    } else if (vistaActual === 'dia') {
        fechaReferenciaSemana.setDate(fechaReferenciaSemana.getDate() - 1);
    } else if (vistaActual === 'mes') {
        fechaReferenciaSemana.setMonth(fechaReferenciaSemana.getMonth() - 1);
    }
    renderizarEcosistema();
});

document.getElementById('btn-siguiente').addEventListener('click', () => {
    if (vistaActual === 'semana') {
        fechaReferenciaSemana.setDate(fechaReferenciaSemana.getDate() + 7);
    } else if (vistaActual === 'dia') {
        fechaReferenciaSemana.setDate(fechaReferenciaSemana.getDate() + 1);
    } else if (vistaActual === 'mes') {
        fechaReferenciaSemana.setMonth(fechaReferenciaSemana.getMonth() + 1);
    }
    renderizarEcosistema();
});