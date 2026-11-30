# 06. Guía de Despliegue y Variables de Entorno

## 1. Requisitos Previos

- **Node.js:** Versión 18.18.0 o superior (recomendado Node 20 LTS o 22 LTS).
- **Gestor de Paquetes:** `npm`, `pnpm` o `yarn`.
- **Servidor de Base de Datos:** Servidor MySQL 8.0+ o MariaDB 10.5+ con permisos de lectura/escritura.

---

## 2. Variables de Entorno (`.env.local`)

Crea un archivo `.env.local` en la raíz de `alko-web` a partir de [`.env.example`](../.env.example), que es la referencia completa:

| Variable | Obligatoria | Uso |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Sí | Dominio canónico: `https://alkoreformas.com` |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Sí | MySQL del panel (contenido, leads, usuarios, candidaturas) |
| `ADMIN_JWT_SECRET` | Sí | Firma de la sesión del panel (mínimo 32 caracteres) |
| `ADMIN_INITIAL_PASSWORD` | Primer arranque | Contraseña inicial del usuario admin (mínimo 12 caracteres) |
| `NEXT_PUBLIC_MEDIA_URL` | Sí (también al compilar) | URL de CloudFront de las imágenes (`https://d214xdfp5j5ja7.cloudfront.net`) |
| `MEDIA_S3_BUCKET`, `MEDIA_S3_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Para subir imágenes | Bucket S3 y clave del usuario IAM del stack `alkoreformas-media` ([`infra/media-alkoreformas.yaml`](../infra/media-alkoreformas.yaml)), que solo puede escribir en `uploads/` |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | Para el asistente | Chat de la web |

La web ya no usa WordPress: no hacen falta `WP_API_URL` ni los ids de Fluent Forms.

### Correo de avisos de presupuesto (Amazon SES)

No va en variables de entorno: se configura en **/admin/ajustes › SMTP** y se guarda en la base de datos.

- Servidor `email-smtp.eu-west-3.amazonaws.com`, puerto `587` (STARTTLS).
- El dominio `alkoreformas.com` está verificado en SES (París) con Easy DKIM. La infraestructura (identidad, DKIM, SPF en TXT, DMARC y el usuario IAM que solo puede enviar como `@alkoreformas.com`) está en [`infra/ses-alkoreformas.yaml`](../infra/ses-alkoreformas.yaml), stack de CloudFormation `alkoreformas-email`.
- Usuario y contraseña SMTP: credenciales SMTP de SES generadas a partir de una clave de acceso de ese usuario IAM. Nunca se suben a git.
- Remitente: una dirección `@alkoreformas.com` (p. ej. `presupuesto@alkoreformas.com`). Destinatarios: uno o varios separados por comas.
- La cuenta de SES está en *sandbox*: solo puede enviar a direcciones verificadas. Las de `@alkoreformas.com` lo están (dominio verificado), que es lo que necesitan los avisos internos. Para escribir a clientes habría que pedir el acceso de producción.

Cada envío de `/api/contacto` guarda el lead en el CRM y manda el aviso. Si fallan las dos cosas, el visitante ve un error para que lo intente de nuevo.

---

## 3. Comandos de Operación

### Instalación de Dependencias
```bash
npm install
```

### Entorno de Desarrollo Local
Inicia el servidor de desarrollo local con recarga rápida (*Hot Module Replacement*):
```bash
npm run dev
```
La aplicación estará disponible en `http://localhost:3000`.

### Compilación para Producción (Build)
Verifica los tipos estáticos de TypeScript, empaqueta los assets optimizados y genera las rutas prerenderizadas:
```bash
npm run build
```

### Ejecución en Servidor de Producción
Inicia el proceso del servidor Next.js optimizado:
```bash
npm run start
```

---

## 4. Opciones Recomendadas de Despliegue

1. **VPS / Servidor Dedicado (Docker o Node.js con PM2):**
   - Ideal para mantener la base de datos MySQL en la misma red y garantizar que la carpeta `public/uploads` mantenga persistencia en disco de manera natural.
   - Ejemplo de comando con PM2:
     ```bash
     pm2 start npm --name "alko-web" -- start
     ```
2. **Plataformas Cloud / Serverless (Vercel / Cloudflare / AWS):**
   - Si se despliega en entornos de funciones serverless efímeras, se recomienda configurar un bucket S3 o Cloudflare R2 para el almacenamiento de archivos subidos (`public/uploads`), asegurando que no se pierdan entre despliegues.
