# Gubby Survival: Roblox HQ (co-op)

Servidor + juego en una sola carpeta. Hasta 8 jugadores por sala.

## Probarlo en tu PC
1. Instala Node.js 18 o superior (https://nodejs.org).
2. En esta carpeta: `npm install` y luego `npm start`.
3. Abre http://localhost:3000. Amigos en tu misma red Wi-Fi pueden entrar con http://TU-IP:3000.

## Ponerlo en internet (gratis)
**Render.com**: crea una cuenta, "New > Web Service", sube esta carpeta a un repositorio de GitHub y conéctalo.
- Build command: `npm install`
- Start command: `npm start`
Render te da una dirección tipo https://tu-juego.onrender.com. Mándala a tus amigos.
(En el plan gratis el servidor se duerme si nadie entra y tarda ~30 s en despertar.)

Railway, Fly.io o cualquier hosting con Node funcionan igual.

## Cómo juegan
Todos abren la dirección y pulsan "Click to start". Con un código de sala distinto forman un grupo privado.
Un jugador (el que lleva más tiempo en la sala) calcula los gubbies; si se va, otro toma el relevo.
