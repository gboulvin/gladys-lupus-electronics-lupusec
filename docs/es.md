# Lupus Electronics LUPUSEC

Alarma LUPUSEC: armar, desarmar, sensores de puerta y movimiento, sirena

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Lupus Electronics LUPUSEC** y pulse **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** y rellene:

- **Dirección de la central**: dirección IP (o nombre) de la central LUPUSEC, con puerto opcional. Asígnele una IP fija en su router.
- **Usar HTTPS** y **Aceptar el certificado autofirmado**: solo si la interfaz web de la central usa HTTPS.
- **Usuario** y **Contraseña**: los de la interfaz web de la central.
- **Intervalo de actualización**: frecuencia de lectura de la central (30 s por defecto, mínimo 10 s).

El botón **Probar la conexión** comprueba la dirección y el acceso. Todo permanece en su red local (solo acceso local): no hace falta ninguna cuenta en la nube.

## Uso

Abra la pestaña Descubrimiento para añadir los dispositivos: la **central de alarma** (interruptores _Armada (ausente)_ y _Armada (en casa)_, y una _Sirena_ de solo lectura), además de cada **contacto de puerta/ventana** y **detector de movimiento** que indique la central. Los demás tipos de sensor se ignoran por ahora.

Activar _Armada (ausente)_ o _Armada (en casa)_ arma la central; desactivar el que esté activo la desarma. Los estados se actualizan según el intervalo configurado.

Los puntos de acceso de la API siguen la biblioteca comunitaria `lupupy` que usa Home Assistant; no se han comprobado en todos los modelos de central. Indique cualquier modelo que se comporte de otra forma.

## Escenas y paneles

**Disparadores**: _Modo de alarma cambiado_ (filtro por nuevo modo), _Alarma activada_, _Puerta o ventana abierta_ y _Movimiento detectado_ (filtro por sensor). Se emite un evento por transición, detectada en cada actualización.

**Acciones**: _Armar o desarmar la alarma_ (modo: desarmada, armada ausente, armada en casa; salida `mode`) y _Actualizar el estado de la alarma_ (salidas `mode`, `open_sensors`). Una acción no emite _Modo de alarma cambiado_, así que una escena no puede entrar en bucle.

**Widget** _Alarma_: indicadores de estado en directo, sensores activos y botones armar / desarmar (con confirmación).

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-lupus-electronics-lupusec/issues).
