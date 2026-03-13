# Focus Prime

Una aplicación web para registrar comidas diarias, entrenamientos y monitorear tu progreso físico, usando Google Sheets como base de datos y Cloudflare R2 para almacenar fotos.

## Características

- **Registro de Comidas**: Sube fotos de tus comidas con descripción, ingredientes (nombre y cantidad), fecha y hora
- **Registro de Entrenamientos**: Registra tus sesiones de entrenamiento con tipo, duración, intensidad y fotos
- **Perfil Personal**: Registra datos como sexo, frecuencia de entrenamientos, estatura, peso y objetivos
- **Checkeos Semanales**: Registra tu progreso con fotos, peso, medidas de cintura y cuello
- **Autenticación Google**: Inicio de sesión seguro con tu cuenta de Google
- **Almacenamiento Híbrido**: Datos en Google Sheets y fotos en Cloudflare R2

## Stack Tecnológico

- **Next.js 15** con App Router
- **TypeScript**
- **Tailwind CSS**
- **Auth.js (NextAuth v5)** para autenticación
- **Google Sheets API** para almacenamiento de datos
- **Cloudflare R2** para almacenamiento de fotos

## Configuración Inicial

### 1. Crear Proyecto en Google Cloud Console

1. Ve a [Google Cloud Console](https://console.cloud.google.com/)
2. Crea un nuevo proyecto o selecciona uno existente
3. Habilita las siguientes APIs:
   - Google Sheets API
   - Google Drive API (solo para almacenar el spreadsheet)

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
cp .env.example .env.local
```

Edita `.env.local` y añade tus credenciales:

```env
# Auth.js Configuration (NextAuth v5)
AUTH_SECRET=your-auth-secret-here
AUTH_GOOGLE_ID=your_google_client_id_here.apps.googleusercontent.com
AUTH_GOOGLE_SECRET=your_google_client_secret_here

# Google Sheets Configuration
SPREADSHEET_NAME=FocusPrime

# Cloudflare R2 Configuration
CLOUDFLARE_ACCOUNT_ID=your-cloudflare-account-id
CLOUDFLARE_R2_ACCESS_KEY_ID=your-r2-access-key-id
CLOUDFLARE_R2_SECRET_ACCESS_KEY=your-r2-secret-access-key
CLOUDFLARE_R2_BUCKET_NAME=focus-prime-photos
CLOUDFLARE_R2_PUBLIC_URL=https://your-bucket-name.r2.dev
```

**Generar AUTH_SECRET:**
```bash
openssl rand -base64 32
```

**Configurar Cloudflare R2:**
Consulta [CLOUDFLARE_R2_SETUP.md](./CLOUDFLARE_R2_SETUP.md) para instrucciones detalladas.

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
2. Autoriza la aplicación para acceder a Google Sheets
3. La app creará automáticamente:
   - Un spreadsheet "FocusPrime" en tu Google Drive con 4 hojas: Meals, Workouts, Checkups, Profile
   - Las fotos se almacenarán en tu bucket de Cloudflare R2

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
focus-prime/
├── app/
│   ├── api/
│   │   ├── auth/[...nextauth]/   # Auth.js endpoints
│   │   ├── meals/                # API de comidas
│   │   ├── workouts/             # API de entrenamientos
│   │   ├── profile/              # API de perfil
│   │   └── checkups/             # API de checkeos
│   ├── layout.tsx                # Layout principal
│   └── page.tsx                  # Página principal
├── components/
│   ├── meals/
│   │   ├── MealModal.tsx         # Modal de comidas
│   │   └── MealCard.tsx          # Tarjeta de comida
│   ├── workouts/
│   │   ├── WorkoutModal.tsx      # Modal de entrenamientos
│   │   └── WorkoutCard.tsx       # Tarjeta de entrenamiento
│   ├── profile/
│   │   └── ProfileForm.tsx       # Formulario de perfil
│   ├── checkups/
│   │   ├── CheckupModal.tsx      # Modal de checkeos
│   │   └── CheckupCard.tsx       # Tarjeta de checkeo
│   └── Providers.tsx             # Providers de Auth.js
├── lib/
│   ├── auth.ts                   # Configuración Auth.js
│   ├── google/
│   │   ├── sheets.ts             # Servicio Google Sheets
│   │   └── drive.ts              # Servicio Google Drive
│   ├── cloudflare/
│   │   └── r2.ts                 # Servicio Cloudflare R2
│   └── utils/
│       ├── imageCompression.ts   # Compresión de imágenes
│       └── pdfGenerator.ts       # Generación de PDFs
└── types/
    ├── index.ts                  # Tipos principales
    └── next-auth.d.ts            # Tipos Auth.js extendidos
```

## Datos Almacenados

### Google Sheets - Hoja "Meals"
- ID, Fecha, Hora, URL de Foto, Descripción, Ingredientes

### Google Sheets - Hoja "Workouts"
- ID, Fecha, Hora, Tipo, Duración, Intensidad, Descripción, URL de Foto, Calorías, Notas

### Google Sheets - Hoja "Checkups"
- ID, Fecha, Peso, Cintura, Cuello, URLs de Fotos, Notas

### Google Sheets - Hoja "Profile"
- Sexo, Entrenamientos/Semana, Estatura, Peso Actual, Objetivo, URL de Foto

### Cloudflare R2 - Bucket "focus-prime-photos"
- Todas las fotos de comidas, entrenamientos, checkeos y perfil

## Deployment

### Vercel (Recomendado)

1. Push tu código a GitHub
2. Importa el proyecto en [Vercel](https://vercel.com)
3. Añade las variables de entorno en Vercel
4. Actualiza `NEXTAUTH_URL` con tu dominio de producción
5. Añade el callback URL de producción en Google Cloud Console

### Variables de Entorno en Producción

Asegúrate de configurar todas las variables de entorno en tu plataforma de deployment:
- `AUTH_GOOGLE_ID`
- `AUTH_GOOGLE_SECRET`
- `AUTH_SECRET`
- `SPREADSHEET_NAME` (opcional)
- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_R2_ACCESS_KEY_ID`
- `CLOUDFLARE_R2_SECRET_ACCESS_KEY`
- `CLOUDFLARE_R2_BUCKET_NAME`
- `CLOUDFLARE_R2_PUBLIC_URL`

## Características Destacadas

- ✅ Exportar datos a PDF con filtros de fecha
- ✅ Compresión automática de imágenes (max 1200px, 70% calidad)
- ✅ URLs instantáneas de imágenes con Cloudflare R2
- ✅ 4 módulos completos: Comidas, Entrenamientos, Checkeos y Perfil
- ✅ Interfaz responsive y moderna

## Mejoras Futuras

- [ ] Recordatorios de comidas y entrenamientos
- [ ] Gráficos de progreso de peso y medidas
- [ ] Cálculo automático de calorías por comida
- [ ] Notificaciones push
- [ ] Modo offline con sincronización
- [ ] Análisis de macros y nutrientes

## Soporte

Si encuentras algún problema:
1. Verifica que las APIs estén habilitadas en Google Cloud
2. Confirma que las variables de entorno estén correctas
3. Revisa los permisos de OAuth en tu cuenta de Google

## Licencia

MIT
