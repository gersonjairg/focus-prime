# Configuración Rápida - Prime Meals

## Pasos para empezar (5 minutos)

### 1. Configurar Google Cloud Console

#### Habilitar APIs
```
1. Ve a https://console.cloud.google.com/
2. Crea un nuevo proyecto "PrimeMeals"
3. Ve a "APIs & Services" > "Library"
4. Busca y habilita:
   - Google Sheets API
   - Google Drive API
```

#### Crear credenciales OAuth
```
1. Ve a "APIs & Services" > "Credentials"
2. Clic en "CREATE CREDENTIALS" > "OAuth client ID"
3. Si es tu primera vez:
   - Clic en "CONFIGURE CONSENT SCREEN"
   - User Type: External
   - App name: Prime Meals
   - User support email: tu email
   - Developer contact: tu email
   - Guardar y continuar hasta el final
4. Volver a "Credentials" > "CREATE CREDENTIALS" > "OAuth client ID"
5. Application type: Web application
6. Name: Prime Meals Web Client
7. Authorized redirect URIs:
   - Añadir: http://localhost:3000/api/auth/callback/google
8. Clic en "CREATE"
9. COPIAR el Client ID y Client Secret
```

### 2. Configurar variables de entorno

```bash
# Copiar el archivo de ejemplo
cp .env.local.example .env.local

# Editar .env.local con tus credenciales
nano .env.local  # o usa tu editor favorito
```

Pega tus credenciales:
```env
GOOGLE_CLIENT_ID=tu_client_id_que_copiaste.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=tu_client_secret_que_copiaste
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=Ghv8vwQorPxJ+jdb8A51vv5Hy3YCBI16QMFokfYuSOM=
SPREADSHEET_NAME=PrimeMeals
```

Generar NEXTAUTH_SECRET:
```bash
openssl rand -base64 32
```

### 3. Instalar y ejecutar

```bash
# Instalar dependencias
npm install

# Ejecutar en desarrollo
npm run dev
```

### 4. Probar la aplicación

1. Abre http://localhost:3000
2. Clic en "Iniciar sesión con Google"
3. Autoriza la aplicación
4. La app creará automáticamente tu spreadsheet y carpeta en Drive

## Verificación de que todo funciona

Después de iniciar sesión, verifica:

1. **Google Drive**: Deberías ver una carpeta "PrimeMeals Photos"
2. **Google Sheets**: Deberías ver un spreadsheet "PrimeMeals" con 3 hojas
3. **App**: Deberías poder navegar entre las 3 pestañas

## Solución de problemas comunes

### Error: "redirect_uri_mismatch"
- Verifica que en Google Cloud Console el redirect URI sea exactamente:
  `http://localhost:3000/api/auth/callback/google`
- NO debe tener espacios ni caracteres adicionales

### Error: "Access blocked: This app's request is invalid"
- Asegúrate de haber configurado la pantalla de consentimiento
- Verifica que hayas habilitado las APIs necesarias

### Error: "Invalid client"
- Verifica que GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET estén correctos
- Asegúrate de que no haya espacios adicionales en .env.local

### La página está en blanco
- Verifica que NextAuth esté configurado correctamente
- Revisa la consola del navegador para errores
- Verifica que todas las dependencias estén instaladas

## Estructura de archivos creados en Google

### En Google Drive
```
📁 PrimeMeals Photos/
   └── meal-123456789.jpg
   └── checkup-123456789-0.jpg
   └── checkup-123456789-1.jpg
```

### En Google Sheets - "PrimeMeals"
```
📊 Sheet: Meals
ID | Date | Time | Photo URL | Description | Ingredients

📊 Sheet: Profile
Sex | Workouts/Week | Height (cm) | Current Weight (kg) | Goal

📊 Sheet: Checkups
ID | Date | Weight (kg) | Waist (cm) | Neck (cm) | Photos | Notes
```

## Próximos pasos

Una vez que todo funcione:

1. Completa tu perfil en la pestaña "Perfil"
2. Registra tu primera comida
3. Haz tu primer checkeo semanal
4. Revisa tus datos en Google Sheets

## Consejos de uso

- Las fotos se suben automáticamente a Google Drive
- Puedes editar manualmente los datos en Google Sheets si lo necesitas
- Los ingredientes se guardan en formato: "Nombre: Cantidad"
- Las fechas y horas son editables antes de guardar
- Puedes subir múltiples fotos en los checkeos

## Deployment (Opcional)

Para poner la app en producción con Vercel:

1. Sube tu código a GitHub (sin .env.local)
2. Importa el proyecto en Vercel
3. Añade las variables de entorno en Vercel
4. Actualiza NEXTAUTH_URL con tu dominio de Vercel
5. Añade el nuevo redirect URI en Google Cloud Console:
   `https://tu-app.vercel.app/api/auth/callback/google`

---

¿Problemas? Revisa el README.md completo para más detalles.
