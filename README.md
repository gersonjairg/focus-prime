# Prime Meals

Una aplicación web para registrar comidas diarias y monitorear tu progreso físico, usando Google Sheets como base de datos y Google Drive para almacenar fotos.

## Características

- **Registro de Comidas**: Sube fotos de tus comidas con descripción, ingredientes (nombre y cantidad), fecha y hora
- **Perfil Personal**: Registra datos como sexo, frecuencia de entrenamientos, estatura, peso y objetivos
- **Checkeos Semanales**: Registra tu progreso con fotos, peso, medidas de cintura y cuello
- **Autenticación Google**: Inicio de sesión seguro con tu cuenta de Google
- **Almacenamiento en Google**: Datos en Google Sheets y fotos en Google Drive

## Stack Tecnológico

- **Next.js 15** con App Router
- **TypeScript**
- **Tailwind CSS**
- **NextAuth.js** para autenticación
- **Google Sheets API** para almacenamiento de datos
- **Google Drive API** para almacenamiento de fotos

## Configuración Inicial

### 1. Crear Proyecto en Google Cloud Console

1. Ve a [Google Cloud Console](https://console.cloud.google.com/)
2. Crea un nuevo proyecto o selecciona uno existente
3. Habilita las siguientes APIs:
   - Google Sheets API
   - Google Drive API

### 2. Configurar OAuth 2.0

1. En la consola de Google Cloud, ve a **APIs & Services** > **Credentials**
2. Clic en **Create Credentials** > **OAuth client ID**
3. Configura la pantalla de consentimiento si es necesario:
   - User Type: External
   - Añade los scopes necesarios (ya configurados en el código)
4. Tipo de aplicación: **Web application**
5. Authorized redirect URIs:
   - `http://localhost:3000/api/auth/callback/google` (desarrollo)
   - `https://tu-dominio.com/api/auth/callback/google` (producción)
6. Guarda el **Client ID** y **Client Secret**

### 3. Variables de Entorno

Crea un archivo `.env.local` en la raíz del proyecto:

```bash
# Copia el archivo de ejemplo
cp .env.local.example .env.local
```

Edita `.env.local` y añade tus credenciales:

```env
# Google OAuth
GOOGLE_CLIENT_ID=tu_client_id_aqui
GOOGLE_CLIENT_SECRET=tu_client_secret_aqui

# NextAuth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=tu_secret_aleatorio_aqui

# Google Sheets (opcional, nombre por defecto: PrimeMeals)
SPREADSHEET_NAME=PrimeMeals
```

**Generar NEXTAUTH_SECRET:**
```bash
openssl rand -base64 32
```

### 4. Instalación de Dependencias

```bash
npm install
```

### 5. Ejecutar en Desarrollo

```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

## Uso

### Primera vez

1. Haz clic en "Iniciar sesión con Google"
2. Autoriza la aplicación para acceder a Google Sheets y Drive
3. La app creará automáticamente:
   - Una carpeta "PrimeMeals Photos" en tu Google Drive
   - Un spreadsheet "PrimeMeals" con 3 hojas: Meals, Profile, Checkups

### Registrar una Comida

1. Ve a la pestaña **Comidas**
2. Sube una foto de tu comida
3. Añade descripción (opcional)
4. Agrega ingredientes con sus cantidades
5. Ajusta fecha/hora si es necesario
6. Haz clic en "Registrar comida"

### Configurar Perfil

1. Ve a la pestaña **Perfil**
2. Completa tus datos personales
3. Guarda el perfil

### Registrar un Checkeo

1. Ve a la pestaña **Checkeos**
2. Sube fotos de tu progreso (frontal, lateral, espalda, etc.)
3. Ingresa peso, medidas de cintura y cuello
4. Añade notas opcionales
5. Haz clic en "Registrar checkeo"

## Estructura del Proyecto

```
prime-meals/
├── app/
│   ├── api/
│   │   ├── auth/[...nextauth]/   # NextAuth endpoints
│   │   ├── meals/                # API de comidas
│   │   ├── profile/              # API de perfil
│   │   └── checkups/             # API de checkeos
│   ├── layout.tsx                # Layout principal
│   └── page.tsx                  # Página principal
├── components/
│   ├── meals/
│   │   ├── MealForm.tsx          # Formulario de comidas
│   │   └── MealsList.tsx         # Lista de comidas
│   ├── profile/
│   │   └── ProfileForm.tsx       # Formulario de perfil
│   ├── checkups/
│   │   ├── CheckupForm.tsx       # Formulario de checkeos
│   │   └── CheckupsList.tsx      # Lista de checkeos
│   └── Providers.tsx             # Providers de NextAuth
├── lib/
│   ├── auth.ts                   # Configuración NextAuth
│   └── google/
│       ├── sheets.ts             # Servicio Google Sheets
│       └── drive.ts              # Servicio Google Drive
└── types/
    ├── index.ts                  # Tipos principales
    └── next-auth.d.ts            # Tipos NextAuth extendidos
```

## Datos Almacenados

### Google Sheets - Hoja "Meals"
- ID, Fecha, Hora, URL de Foto, Descripción, Ingredientes

### Google Sheets - Hoja "Profile"
- Sexo, Entrenamientos/Semana, Estatura, Peso Actual, Objetivo

### Google Sheets - Hoja "Checkups"
- ID, Fecha, Peso, Cintura, Cuello, URLs de Fotos, Notas

### Google Drive - Carpeta "PrimeMeals Photos"
- Todas las fotos de comidas y checkeos

## Deployment

### Vercel (Recomendado)

1. Push tu código a GitHub
2. Importa el proyecto en [Vercel](https://vercel.com)
3. Añade las variables de entorno en Vercel
4. Actualiza `NEXTAUTH_URL` con tu dominio de producción
5. Añade el callback URL de producción en Google Cloud Console

### Variables de Entorno en Producción

Asegúrate de configurar todas las variables de entorno en tu plataforma de deployment:
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `NEXTAUTH_URL` (tu dominio de producción)
- `NEXTAUTH_SECRET`
- `SPREADSHEET_NAME` (opcional)

## Mejoras Futuras

- [ ] Recordatorios de comidas
- [ ] Gráficos de progreso de peso
- [ ] Cálculo automático de calorías
- [ ] Exportar datos a PDF
- [ ] Notificaciones push
- [ ] Modo offline con sincronización

## Soporte

Si encuentras algún problema:
1. Verifica que las APIs estén habilitadas en Google Cloud
2. Confirma que las variables de entorno estén correctas
3. Revisa los permisos de OAuth en tu cuenta de Google

## Licencia

MIT
