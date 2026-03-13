# Guía de Configuración de Cloudflare R2

Esta guía te ayudará a configurar Cloudflare R2 para el almacenamiento de imágenes en la aplicación Prime Meals.

## ¿Por qué Cloudflare R2?

- **URLs instantáneas**: Las imágenes son accesibles inmediatamente desde cualquier dispositivo
- **Sin problemas de sincronización entre dispositivos**: A diferencia de IndexedDB, las URLs de R2 funcionan en todos los dispositivos
- **Económico**: El plan gratuito incluye 10GB de almacenamiento y 1 millón de operaciones Clase A por mes
- **Alto rendimiento**: CDN global que garantiza carga rápida de imágenes
- **API compatible con S3**: Fácil integración usando AWS SDK

## Pasos de Configuración

### 1. Crear una Cuenta de Cloudflare

1. Ve al [Panel de Cloudflare](https://dash.cloudflare.com/)
2. Regístrate para obtener una cuenta gratuita si no tienes una
3. Anota tu Account ID del panel de control

### 2. Crear un Bucket R2

1. Navega a **R2** en la barra lateral
2. Haz clic en **Create bucket**
3. Ingresa un nombre para el bucket (ej: `focus-prime-photos`)
4. Haz clic en **Create bucket**

### 3. Obtener Credenciales de API R2

1. En la sección R2, haz clic en **Manage R2 API Tokens**
2. Haz clic en **Create API token**
3. Dale un nombre (ej: `focus-prime-app`)
4. Establece los permisos a **Admin Read & Write**
5. Haz clic en **Create API token**
6. **Importante**: Copia el Access Key ID y Secret Access Key - no podrás ver el secreto nuevamente

### 4. Configurar Acceso Público

1. Ve a la configuración de tu bucket
2. Haz clic en la pestaña **Settings**
3. En **Public Access**, habilita **Allow Access**
4. Anota la URL pública del bucket (formato: `https://your-bucket-name.r2.dev`)

Alternativamente, puedes configurar un dominio personalizado:
1. Ve a la configuración del bucket
2. Haz clic en **Connect Domain**
3. Ingresa tu dominio o subdominio (ej: `photos.tudominio.com`)
4. Sigue las instrucciones de configuración DNS

### 5. Actualizar Variables de Entorno

Agrega las siguientes variables a tu archivo `.env.local`:

```env
CLOUDFLARE_ACCOUNT_ID=tu-account-id-del-dashboard
CLOUDFLARE_R2_ACCESS_KEY_ID=tu-access-key-id
CLOUDFLARE_R2_SECRET_ACCESS_KEY=tu-secret-access-key
CLOUDFLARE_R2_BUCKET_NAME=focus-prime-photos
CLOUDFLARE_R2_PUBLIC_URL=https://tu-bucket-name.r2.dev
```

### 6. Verificar Configuración

1. Reinicia tu servidor de desarrollo: `npm run dev`
2. Intenta subir una imagen a través de la aplicación
3. La imagen debería ser accesible instantáneamente desde cualquier dispositivo

## Límites del Plan Gratuito

El plan gratuito de Cloudflare R2 incluye:
- **Almacenamiento**: 10 GB por mes
- **Operaciones Clase A** (escrituras): 1 millón por mes
- **Operaciones Clase B** (lecturas): 10 millones por mes
- **Egreso**: Gratis (sin cargos por ancho de banda)

Para la mayoría de casos de uso personal, el plan gratuito es más que suficiente.

## Migración desde Google Drive

La aplicación ha sido actualizada para usar Cloudflare R2 en lugar de Google Drive. Cambios clave:

1. **Sin más retrasos**: Las imágenes están disponibles instantáneamente (sin espera de 3 segundos)
2. **Sin más caché**: El almacenamiento en caché de IndexedDB ha sido eliminado ya que las URLs de R2 funcionan inmediatamente
3. **Sincronización entre dispositivos**: Las imágenes subidas desde el móvil son visibles instantáneamente en escritorio
4. **Limpieza automática**: Cuando eliminas una comida/entrenamiento/checkup, las imágenes asociadas se eliminan automáticamente de R2

## Solución de Problemas

### Las imágenes no cargan
- Verifica que tu bucket tenga el acceso público habilitado
- Comprueba que la URL pública en `.env.local` coincida con la URL pública de tu bucket
- Asegúrate de que las credenciales API tengan permisos de lectura/escritura

### Errores al subir
- Verifica que tus credenciales API sean correctas
- Comprueba que no hayas excedido los límites del plan gratuito
- Asegúrate de que el nombre del bucket coincida exactamente

### Errores CORS (si usas dominio personalizado)
1. Ve a la configuración del bucket
2. Agrega la política CORS:
```json
[
  {
    "AllowedOrigins": ["*"],
    "AllowedMethods": ["GET", "PUT", "POST", "DELETE"],
    "AllowedHeaders": ["*"]
  }
]
```

## Soporte

Para más información, visita la [Documentación de Cloudflare R2](https://developers.cloudflare.com/r2/).
