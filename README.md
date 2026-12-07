# Reservo · Reserva de salas de estudio

Aplicación web para reservar salas de estudio de un campus universitario sin choques de horario. Permite ver la disponibilidad por mes, semana, día o agenda, filtrar por sala y llevar las reservas al calendario del celular.

🔗 **Demo en vivo:** https://thetarthment.github.io/reservo/
💡 En la pantalla de inicio pulsa **"Probar demo sin registrarse"** para entrar con un usuario de ejemplo y una semana de reservas cargada.

<!-- Capturas: agrega aquí 2–3 imágenes (login, vista mes, agenda en modo oscuro) -->

## Funcionalidades

- **Cuatro vistas:** mes, semana, día (detalle por sala) y agenda con las próximas reservas agrupadas por día.
- **Resumen semanal:** reservas de la semana, horas reservadas, sala más pedida y tu próxima reserva.
- **Filtro por sala:** toca una sala en el panel lateral para mostrarla u ocultarla en todas las vistas (se recuerda entre visitas).
- **Exportar al calendario:** cada reserva se descarga como `.ics`, compatible con Google Calendar, Outlook y el calendario de Apple.
- **Reglas de negocio:** sin choques de horario en una misma sala, máximo 4 horas seguidas, horario de 07:00 a 23:00 y sin reservas en fechas u horas pasadas.
- **CRUD de reservas** con modal de edición, cierre con `Esc` o clic fuera y notificaciones tipo *toast*.
- **Modo claro / oscuro** que recuerda la preferencia del usuario.
- **Responsive:** en celular el calendario mensual cabe completo y cada reserva se muestra como una barra de color.
- **Modo demo** para probar la app sin registrarse.

## Tecnologías

- **HTML5** semántico.
- **CSS** con variables para temas, Grid/Flexbox y media queries. Tipografía *Plus Jakarta Sans*.
- **JavaScript (Vanilla)**: renderizado del calendario, validaciones, cálculo de fechas nativo y generación de archivos `.ics`, sin frameworks.
- **LocalStorage** para persistir usuarios, reservas y preferencias en el navegador.

## Ejecutar localmente

No necesita instalación: clona el repositorio y abre `index.html`, o sirve la carpeta con cualquier servidor estático:

```bash
git clone https://github.com/TheTarthment/reservo.git
cd reservo
python3 -m http.server 8000
```

## Autor

**Martín Castro** — Diseñador web · [GitHub](https://github.com/TheTarthment)
