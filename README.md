# Dot. Estudio de Software

Sitio estático con escenas animadas por el scroll. Si el dispositivo pide reducir el movimiento, las mismas secciones se muestran como una página común.
El código y los recursos están en `public/`. El sitio se sirve sin paso de compilación.

## Vista local

Desde la raíz del repositorio:

```bash
python3 -m http.server 8000 --directory public
```

Abrí [http://localhost:8000](http://localhost:8000).

## Firebase Hosting

La web está publicada en [dotx.web.app](https://dotx.web.app/).
El destino `estudio` apunta al sitio `dotx` dentro del proyecto `dot-estudio-software`.

Desde la raíz del repositorio, con una sesión de Firebase autorizada:

```bash
npx -y firebase-tools@latest deploy --only hosting:estudio --project dot-estudio-software
```

## Volver al diseño anterior

El diseño previo al rediseño de enero de 2027 quedó en el commit `be05829`. Para recuperarlo:

```bash
git checkout be05829 -- public && git clean -fd public/fonts
```
