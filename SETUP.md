# Configuración Rápida - Focus Prime

## Pasos para empezar (10 minutos)

### 1. Configurar Google Cloud Console

#### Habilitar APIs
```
1. Ve a https://console.cloud.google.com/
2. Crea un nuevo proyecto "FocusPrime"
3. Ve a "APIs & Services" > "Library"
4. Busca y habilita:
   - Google Sheets API
   - Google Drive API (solo para almacenar el spreadsheet, las fotos van a Cloudflare R2)
```

#### Crear credenciales OAuth
```
1. Ve a "APIs & Services" > "Credentials"
2. Clic en "CREATE CREDENTIALS" > "OAuth client ID"
3. Si es tu primera vez:
   - Clic en "CONFIGURE CONSENT SCREEN"
   - User Type: External
   - App name: Focus Prime
   - User support email: tu email
   - Developer contact: tu email
   - Guardar y continuar hasta el final
4. Volver a "Credentials" > "CREATE CREDENTIALS" > "OAuth client ID"
5. Application type: Web application
6. Name: Focus Prime Web Client
7. Authorized redirect URIs:
   - Añadir: http://localhost:3000/api/auth/callback/google
8. Clic en "CREATE"
9. COPIAR el Client ID y Client Secret
```

### 2. Configurar Cloudflare R2

**Importante**: Las imágenes ahora se almacenan en Cloudflare R2 para garantizar acceso instantáneo desde cualquier dispositivo.

Sigue la guía completa en [CLOUDFLARE_R2_SETUP.md](./CLOUDFLARE_R2_SETUP.md) para:
1. Crear una cuenta de Cloudflare (gratis)
2. Crear un bucket R2
3. Obtener las credenciales de API
4. Habilitar acceso público

### 3. Configurar variables de entorno

```bash
# Copiar el archivo de ejemplo
cp .env.example .env.local

# Editar .env.local con tus credenciales
nano .env.local  # o usa tu editor favorito
```

Completa todas las variables:
```env
# Auth.js Configuration
AUTH_SECRET=tu-secret-generado-con-openssl
AUTH_GOOGLE_ID=tu_client_id_que_copiaste.apps.googleusercontent.com
AUTH_GOOGLE_SECRET=tu_client_secret_que_copiaste

# Cloudflare R2 Configuration
CLOUDFLARE_ACCOUNT_ID=tu-account-id-de-cloudflare
CLOUDFLARE_R2_ACCESS_KEY_ID=tu-r2-access-key-id
CLOUDFLARE_R2_SECRET_ACCESS_KEY=tu-r2-secret-access-key
CLOUDFLARE_R2_BUCKET_NAME=focus-prime-photos
CLOUDFLARE_R2_PUBLIC_URL=https://tu-bucket.r2.dev
```

Generar AUTH_SECRET:
```bash
openssl rand -base64 32
```

### 4. Instalar y ejecutar

```bash
# Instalar dependencias
npm install

# Ejecutar en desarrollo
npm run dev
```

### 5. Probar la aplicación

1. Abre http://localhost:3000
2. Clic en "Iniciar sesión con Google"
3. Autoriza la aplicación
4. La app creará automáticamente tu spreadsheet "FocusPrime" en Google Sheets
5. Las fotos se subirán a Cloudflare R2

## Verificación de que todo funciona

Después de iniciar sesión, verifica:

1. **Google Sheets**: Deberías ver un spreadsheet "FocusPrime" con 4 hojas (Meals, Workouts, Checkups, Profile)
2. **Cloudflare R2**: Las imágenes se suben al bucket que configuraste
3. **App**: Deberías poder navegar entre las pestañas y subir fotos

## Solución de problemas comunes

### Error: "redirect_uri_mismatch"
- Verifica que en Google Cloud Console el redirect URI sea exactamente:
  `http://localhost:3000/api/auth/callback/google`
- NO debe tener espacios ni caracteres adicionales

### Error: "Access blocked: This app's request is invalid"
- Asegúrate de haber configurado la pantalla de consentimiento
- Verifica que hayas habilitado las APIs necesarias

### Error: "Invalid client"
- Verifica que AUTH_GOOGLE_ID y AUTH_GOOGLE_SECRET estén correctos
- Asegúrate de que no haya espacios adicionales en .env.local

### Error: "Missing Cloudflare R2 configuration"
- Verifica que todas las variables CLOUDFLARE_* estén configuradas
- Asegúrate de haber creado el bucket R2 y habilitado acceso público
- Revisa [CLOUDFLARE_R2_SETUP.md](./CLOUDFLARE_R2_SETUP.md) para más detalles

### Las imágenes no cargan
- Verifica que el bucket R2 tenga acceso público habilitado
- Comprueba que CLOUDFLARE_R2_PUBLIC_URL sea correcto
- Las imágenes deberían cargarse instantáneamente (no hay delay)

### La página está en blanco
- Verifica que Auth.js esté configurado correctamente
- Revisa la consola del navegador para errores
- Verifica que todas las dependencias estén instaladas

## Estructura de datos

### En Cloudflare R2
```
📦 Bucket: focus-prime-photos/
   └── photos/
       ├── meal-1234567890.jpg
       ├── workout-1234567891.jpg
       ├── checkup-1234567892-0.jpg
       └── checkup-1234567892-1.jpg
```

### En Google Sheets - "FocusPrime"
```
📊 Sheet: Meals
ID | Date | Time | Photo URL | Description | Ingredients

📊 Sheet: Workouts
ID | Date | Time | Type | Duration | Intensity | Description | Photo URL | Calories | Notes

📊 Sheet: Checkups
ID | Date | Weight (kg) | Waist (cm) | Neck (cm) | Photos | Notes

📊 Sheet: Profile
Gender | Workouts/Week | Height | Weight | Goal | Photo URL
```

## Próximos pasos

Una vez que todo funcione:

1. Completa tu perfil en la pestaña "Perfil"
2. Registra tu primera comida
3. Haz tu primer checkeo semanal
4. Registra tus entrenamientos
5. Revisa tus datos en Google Sheets

## Consejos de uso

- Las fotos se suben automáticamente a Cloudflare R2 (acceso instantáneo)
- Las fotos son accesibles desde cualquier dispositivo sin delay
- Puedes editar manualmente los datos en Google Sheets si lo necesitas
- Los ingredientes se guardan en formato: "Nombre: Cantidad unidad"
- Las fechas y horas son editables antes de guardar
- Puedes subir múltiples fotos en los checkeos

## Deployment (Opcional)

Para poner la app en producción con Vercel:

1. Sube tu código a GitHub (sin .env.local)
2. Importa el proyecto en Vercel
3. Añade las variables de entorno en Vercel (todas las de AUTH_* y CLOUDFLARE_*)
4. Actualiza AUTH_URL con tu dominio de Vercel
5. Añade el nuevo redirect URI en Google Cloud Console:
   `https://tu-app.vercel.app/api/auth/callback/google`

**Nota**: Las imágenes de Cloudflare R2 funcionarán automáticamente en producción ya que tienen URLs públicas.

---

¿Problemas? Revisa:
- [CLOUDFLARE_R2_SETUP.md](./CLOUDFLARE_R2_SETUP.md) para configuración de imágenes
- La consola del navegador para errores específicos
- Los logs del servidor (`npm run dev`)
