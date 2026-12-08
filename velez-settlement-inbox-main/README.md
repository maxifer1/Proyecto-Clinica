# Velez Settlement Inbox

# DESARROLLO DE BUZÓN DIGITAL DE CONSULTAS DE LIQUIDACIONES
## Clínica Privada Vélez Sarsfield

Quiero desarrollar una aplicación web institucional llamada **Buzón de Consultas de Liquidaciones**, destinada a los médicos de la Clínica Privada Vélez Sarsfield.

El objetivo es centralizar las consultas, reclamos y solicitudes relacionadas con las liquidaciones médicas, permitiendo que cada profesional pueda registrar sus inquietudes y realizar un seguimiento de manera sencilla.

### 1. IDENTIDAD INSTITUCIONAL Y DISEÑO

La aplicación debe tener una estética profesional, moderna, limpia e institucional.

Utilizar exclusivamente el logotipo oficial y autorizado de la Clínica Privada Vélez Sarsfield que adjunto como recurso.

IMPORTANTE:
- No modificar el logotipo.
- No recrearlo mediante inteligencia artificial.
- No alterar sus proporciones ni sus colores.
- No utilizar logotipos ficticios.
- No inventar una identidad institucional diferente.

Extraer del logotipo los colores predominantes y establecer una paleta cromática coherente con la identidad visual de la Clínica.

Utilizar:
- Color institucional para encabezados, botones principales y elementos destacados.
- Colores secundarios para tarjetas y elementos de navegación.
- Fondos blancos y grises muy suaves.
- Tipografía moderna, legible y profesional.
- Iconografía sencilla y consistente.

Evitar:
- Colores demasiado llamativos.
- Degradados excesivos.
- Animaciones innecesarias.
- Diseños recargados.
- Apariencia de plantilla genérica.

La aplicación debe transmitir confianza, seriedad y facilidad de uso.

### 2. PANTALLA PRINCIPAL

Crear una página de inicio que contenga:

- Logotipo oficial de la Clínica.
- Título: "Liquidaciones Médicas".
- Subtítulo: "Buzón de consultas y seguimiento".
- Texto de bienvenida: "Estamos para ayudarlo. Desde aquí podrá registrar sus consultas relacionadas con las liquidaciones médicas y realizar su seguimiento".

Incorporar dos opciones principales, visualmente diferenciadas:

**A. NUEVA CONSULTA**
Permite registrar una consulta o reclamo.

**B. SEGUIMIENTO DE CONSULTAS**
Permite consultar el estado de una solicitud previamente registrada.

Debajo, agregar una pequeña explicación de cómo funciona el sistema en tres o cuatro pasos.

### 3. FORMULARIO DE NUEVA CONSULTA

Diseñar un formulario intuitivo, dividido en secciones.

**Datos del profesional:**
- Nombre y apellido.
- Correo electrónico.
- Matrícula profesional (opcional).
- Sede correspondiente.

**Información de la consulta:**
- Período de liquidación (mes y año).
- Tipo de consulta:
  - Cirugías.
  - Prestaciones.
  - Coseguros.
  - Particulares.
  - Pronto Pago.
  - Débitos.
  - Descuentos.
  - Bonificaciones.
  - Otros.

**Motivo:**
Permitir seleccionar una categoría que identifique el problema.

**Descripción:**
Incorporar un campo amplio donde el médico pueda explicar detalladamente su consulta.

Agregar la posibilidad de adjuntar archivos, como planillas, comprobantes o capturas de pantalla.

Incluir un botón destacado: "ENVIAR CONSULTA".

Validar que los campos obligatorios estén completos antes de permitir el envío.

### 4. CONFIRMACIÓN Y NÚMERO DE SEGUIMIENTO

Una vez enviada la consulta:

- Generar automáticamente un número único de seguimiento.
- Utilizar una numeración correlativa, por ejemplo: LIQ-0001.
- Mostrar una pantalla de confirmación.
- Informar que la solicitud fue recibida correctamente.
- Permitir copiar el número de seguimiento.
- Mostrar un mensaje indicando que podrá consultar el estado posteriormente.

No permitir que una consulta se registre dos veces accidentalmente por múltiples clics.

### 5. SEGUIMIENTO

Crear una pantalla donde el médico pueda ingresar su número de seguimiento y consultar:

- Número de solicitud.
- Fecha de creación.
- Período informado.
- Motivo.
- Estado actual.
- Última actualización.
- Respuesta del área de Liquidaciones, cuando corresponda.

Los estados posibles serán:

- Pendiente.
- En análisis.
- Resuelto.

El médico debe poder visualizar el historial de actualizaciones de su solicitud.

### 6. PANEL ADMINISTRATIVO

Crear un área privada para el personal autorizado de Liquidaciones.

Debe permitir:

- Visualizar todas las consultas recibidas.
- Buscar por número de seguimiento.
- Filtrar por período.
- Filtrar por médico.
- Filtrar por motivo.
- Filtrar por sede.
- Filtrar por estado.
- Abrir cada solicitud y consultar sus detalles.
- Modificar el estado.
- Agregar respuestas o comentarios visibles para el médico.
- Consultar los archivos adjuntos.

Incluir un tablero con indicadores:

- Total de consultas recibidas.
- Consultas pendientes.
- Consultas en análisis.
- Consultas resueltas.

Agregar una tabla clara y ordenada con todas las solicitudes.

### 7. ORGANIZACIÓN POR SEDES

Contemplar las sedes de la Clínica.

Las solicitudes deben identificar a qué sede corresponde cada profesional.

Permitir establecer reglas de asignación para que las consultas lleguen al responsable correspondiente.

La administración debe poder visualizar todas las solicitudes, mientras que cada responsable podrá gestionar las que tenga asignadas.

### 8. EXPERIENCIA DE USUARIO

La aplicación debe ser extremadamente sencilla.

Consideraciones:
- Diseño adaptable a celulares, tablets y computadoras.
- Botones grandes y claramente identificados.
- Formularios fáciles de completar.
- Mensajes de error comprensibles.
- Confirmaciones visuales.
- Navegación simple.
- Lenguaje profesional, cordial y sin tecnicismos innecesarios.

Todo el sistema debe estar en español.

Utilizar siempre un trato formal hacia los profesionales.

### 9. SEGURIDAD Y ALMACENAMIENTO

Implementar una base de datos que permita almacenar las solicitudes de forma persistente.

Si se utiliza Supabase:
- Configurar correctamente las políticas de seguridad RLS.
- Proteger el panel administrativo mediante autenticación.
- Evitar que un médico pueda consultar solicitudes ajenas.
- Proteger los archivos adjuntos.
- No exponer credenciales ni claves privadas en el frontend.

No solicitar información clínica de pacientes ni datos personales que no sean necesarios para gestionar una liquidación.

### 10. INDICACIONES DE DESARROLLO

Quiero que primero construyas una interfaz visual completa y funcional.

No quiero solamente una maqueta estática.

Los formularios, botones, filtros, seguimiento y panel administrativo deben funcionar realmente.

Antes de implementar integraciones externas, explicá qué servicios se necesitan y cómo se conectarán.

No incorporar inteligencia artificial en esta primera versión. Priorizar un sistema sencillo, estable y fácil de mantener.

No modificar otras funcionalidades ni archivos del proyecto que no sean necesarios.

El resultado debe parecer un sistema institucional desarrollado especialmente para la Clínica Privada Vélez Sarsfield, no una plantilla genérica.

**Prioridad principal: facilidad de uso para los médicos, organización para Liquidaciones y una identidad visual institucional impecable.**

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/1b3d73b7-5f19-46aa-8e6f-d80ed20f04bc).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
