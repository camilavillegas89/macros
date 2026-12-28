# Macros

App para llevar la cuenta de las **porciones** de cada día (proteínas, carbohidratos, grasas, frutas, lácteos y vegetales), instalable en el iPhone como PWA.

- **Día**: comidas separadas en desayuno, almuerzo, cena y snacks, más el ejercicio del día. Muestra las porciones contra tus metas y los gramos aproximados de proteína, carbohidratos y grasa.
- **Registro**: eliges un alimento y cuántas porciones comiste, o anotas solo el grupo y el número de porciones.
- **Alimentos**: tus alimentos, a cuánto equivale 1 porción y en qué grupos cuenta (ej. leguminosas = 1 proteína + 1 carbohidrato).
- **Historial**: gráficas de 7, 14 o 30 días y una tabla por día.
- **Metas**: porciones por grupo; 0 = libre consumo.

Los datos se guardan en Supabase. Cada usuario solo puede ver sus propios datos (Row Level Security).

## Puesta en marcha

### 1. Supabase (gratis)
1. Crea una cuenta y un proyecto en [supabase.com](https://supabase.com).
2. Ve a **SQL Editor → New query**, pega el contenido de [`supabase/schema.sql`](supabase/schema.sql) y dale a **Run**.
   Si tu proyecto se creó con la versión anterior (en gramos), corre también [`supabase/migrations/002_porciones.sql`](supabase/migrations/002_porciones.sql).
3. En **Project Settings → API** copia la **Project URL** y la clave **anon public**.
4. En **Authentication → URL Configuration** pon como **Site URL** la dirección de la app (paso 2).

### 2. Publicar en GitHub Pages (gratis)
1. Pon la Project URL y la clave *publishable* en [`.env.production`](.env.production).
2. En **Settings → Pages**, en *Source*, elige **GitHub Actions**.
3. Ve a **Actions → Publicar en GitHub Pages → Run workflow** (o haz cualquier push a `main`).
4. La app queda en `https://<tu-usuario>.github.io/<nombre-del-repo>/`.

> La clave *publishable* está pensada para ser pública: lo que protege los datos son las políticas de seguridad del esquema.

### 3. Instalar en el iPhone
1. Abre la dirección en **Safari**.
2. Toca **Compartir → Agregar a pantalla de inicio**.
3. Abre la app desde el ícono, crea tu cuenta y confirma el email.

Cuando ya tengas tu cuenta, puedes desactivar el registro de cuentas nuevas en Supabase (**Authentication → Sign In / Providers → Allow new users to sign up**) para que nadie más pueda usar tu proyecto.

## Desarrollo local

```bash
cp .env.example .env.local   # y rellena los valores
npm install
npm run dev
```
