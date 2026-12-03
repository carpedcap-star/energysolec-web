-- Artículos educativos iniciales del blog (generado desde src/content/blog-iniciales.ts; no lo edites a mano).
-- Se insertan como BORRADORES: no se publica nada. Después, en /admin/blog, revisa cada uno, agrega su portada y
-- márcalo «Publicado». Idempotente: un artículo cuya URL ya existe no se toca (ni se pisan las ediciones del panel).
-- Ejecútalo en el SQL Editor de Supabase solo con autorización: Preview y producción comparten la base.
begin;
insert into blog_posts (slug, title, excerpt, body_md, category, seo_title, seo_description, published, published_at)
select v.slug, v.title, v.excerpt, v.body_md, v.category, v.seo_title, v.seo_description, false, null
from (values
  ($blog$como-funciona-un-sistema-solar-fotovoltaico$blog$, $blog$Cómo funciona un sistema solar fotovoltaico$blog$, $blog$Del sol al tomacorriente: qué hace cada equipo de un sistema fotovoltaico, de qué depende cuánto produce y qué revisar antes de instalar uno.$blog$, $blog$Un sistema solar fotovoltaico convierte la luz del sol en electricidad que puedes usar en tu casa o tu negocio, sin combustión, sin ruido y sin partes móviles. Aquí te explicamos el recorrido de la energía, paso a paso.

## 1. Los paneles: de luz a corriente continua

Cada panel está formado por celdas de silicio. Cuando la luz del sol incide sobre ellas, se genera una corriente eléctrica: es el **efecto fotovoltaico**. Esa corriente es **continua (DC)**, como la de una batería, y aumenta con la intensidad de la radiación solar.

Los paneles se conectan entre sí en grupos llamados *strings* para alcanzar la tensión y la potencia que necesita el inversor.

## 2. El inversor: de corriente continua a alterna

Tus equipos funcionan con **corriente alterna (AC)**, la misma que entrega la red. El inversor transforma la corriente continua de los paneles en alterna, sincronizada con la red, y además:

- busca en todo momento el punto de máxima potencia de los paneles (seguimiento MPPT);
- supervisa la red y se desconecta por seguridad si esta falla (protección anti-isla);
- registra la producción para que puedas consultarla desde el celular o la computadora.

## 3. Protecciones y cableado

Entre los paneles, el inversor y tu tablero se instalan protecciones en corriente continua y alterna, puesta a tierra y cableado dimensionado para la corriente del sistema. Son la parte menos visible, pero de ellas depende la seguridad de la instalación.

## 4. Tu consumo y la red

La energía del sistema se consume primero en tu propia instalación. Si en un momento produces más de lo que consumes, el excedente puede ir a la red y registrarse en un **medidor bidireccional**, según la normativa vigente. De noche, o cuando produces menos, la red complementa tu consumo.

Si además quieres energía durante los apagones o de noche, el sistema necesita **baterías** y un inversor híbrido. Lo explicamos en [Diferencias entre sistemas On Grid, Hybrid y Off Grid](/blog/diferencias-entre-sistemas-on-grid-hybrid-y-off-grid).

## ¿De qué depende cuánto produce?

- **Recurso solar del sitio:** la radiación cambia según la ubicación y la época del año.
- **Orientación e inclinación** de los paneles.
- **Sombras** de árboles, edificios, tanques o antenas, incluso parciales.
- **Temperatura:** los paneles rinden menos cuando se calientan mucho.
- **Pérdidas del sistema:** cableado, inversor, suciedad y envejecimiento de los equipos.

Por eso, un buen estudio parte de tus planillas de consumo y del recurso solar de tu ubicación exacta, y aplica las pérdidas del sistema una sola vez, sin inflar los resultados.

## Antes de instalar

1. Revisa tus planillas de los últimos meses: tu consumo define el tamaño del sistema.
2. Verifica el espacio disponible y el estado de la cubierta.
3. Define tu objetivo: reducir la factura, tener respaldo ante apagones o ambos.
4. Pide una propuesta con los supuestos a la vista: producción estimada, ahorro frente a tu facturación real y retorno simple.

Puedes hacer una primera estimación con nuestra [calculadora solar](/calculadora), a partir de tu planilla y tu ubicación.$blog$, $blog$Energía solar residencial$blog$, $blog$Cómo funciona un sistema solar fotovoltaico$blog$, $blog$Paneles, inversor, protecciones y medidor: qué hace cada parte de un sistema solar fotovoltaico y de qué depende su producción.$blog$),
  ($blog$como-proteger-tu-hogar-frente-a-los-apagones$blog$, $blog$Cómo proteger tu hogar frente a los apagones$blog$, $blog$Baterías, inversores híbridos y respaldo con o sin paneles: cómo mantener encendido lo esencial cuando se va la luz y cómo elegir la solución adecuada.$blog$, $blog$Los cortes de energía afectan la refrigeración de los alimentos, el internet, la seguridad y el trabajo desde casa. Hay varias formas de proteger tu hogar; la adecuada depende de qué necesitas mantener encendido y por cuánto tiempo.

## Primero: ¿qué quieres respaldar?

El punto de partida no es el equipo, sino tu lista de **cargas críticas**. Una forma práctica de pensarlo:

- **Esenciales:** iluminación, refrigeradora, internet y router, televisión, computadoras, cargadores de celular, cámaras y alarma.
- **Ampliado:** además, bomba de agua, microondas, lavadora o portón eléctrico.
- **Alto consumo:** aire acondicionado, cocina de inducción, ducha o calefón eléctrico. Solo con un sistema dimensionado específicamente para ello.

Con esa lista se calcula la potencia que debe entregar el inversor y la energía que deben almacenar las baterías.

## Respaldo sin paneles

Un **inversor con baterías** que se cargan desde la red cuando hay servicio. Al detectar un corte, el sistema pasa a alimentar las cargas respaldadas.

- Protege tus cargas esenciales durante el corte, por un tiempo que depende de la capacidad instalada.
- No reduce tu factura.
- Si el inversor es híbrido, puedes sumar paneles más adelante.

## Respaldo con paneles (sistema híbrido)

Paneles, inversor híbrido y baterías trabajando juntos:

- De día, los paneles abastecen tu casa y cargan las baterías.
- De noche, las baterías alimentan tu casa y la red complementa.
- En un apagón, el sistema se aísla de la red y mantiene las cargas respaldadas; si es de día, los paneles siguen recargando las baterías.

Además de protegerte en los cortes, **reduce tu factura todos los días**.

## Un sistema solar sin baterías no te respalda

Es una confusión frecuente: un sistema conectado a la red (On Grid) **se apaga por seguridad cuando falla la red**, aunque haya sol. Así se protege a los técnicos que trabajan en las líneas. Para tener energía en un apagón necesitas baterías y un inversor preparado para operar aislado.

## Qué buscar en las baterías

- **Química LiFePO4 (litio ferrofosfato):** estable, segura y de larga vida útil.
- **Gestión electrónica (BMS)** que supervise temperatura, tensión y corriente de las celdas.
- **Sin mantenimiento**, aptas para interiores.
- **Ampliables**, si prevés que tu consumo crecerá.

## Instalación segura

El respaldo debe instalarse con un **tablero de cargas respaldadas** separado y las protecciones adecuadas, para que el sistema nunca inyecte energía a la red durante un corte. Evita conexiones improvisadas.

¿Quieres saber qué necesitas? Revisa nuestras [soluciones residenciales](/soluciones/residencial) o haz una estimación en la [calculadora](/calculadora).$blog$, $blog$Almacenamiento energético$blog$, $blog$Cómo proteger tu hogar frente a los apagones$blog$, $blog$Respaldo con baterías de litio, con o sin paneles solares: qué equipos puedes mantener encendidos durante un corte y cómo dimensionarlo.$blog$),
  ($blog$diferencias-entre-sistemas-on-grid-hybrid-y-off-grid$blog$, $blog$Diferencias entre sistemas On Grid, Hybrid y Off Grid$blog$, $blog$Conectado a la red, híbrido o aislado: cómo se comporta cada sistema de día, de noche y en un apagón, y cuál conviene según tu objetivo.$blog$, $blog$Todos los sistemas solares parten de lo mismo, paneles e inversor, pero se comportan de forma muy distinta según cómo se relacionan con la red y si tienen baterías. Esta es la diferencia.

## On Grid: conectado a la red

Paneles e inversor conectados a la red pública, **sin baterías**.

- **De día:** los paneles abastecen tu consumo; los excedentes se registran en el medidor bidireccional, según la normativa vigente.
- **De noche:** tomas la energía de la red, como siempre.
- **En un apagón:** el inversor se desconecta por seguridad (protección anti-isla). **No hay respaldo.**

**Conviene si** tu objetivo principal es reducir la factura con la menor inversión, y los cortes no son un problema para ti.

## Hybrid: red y baterías

Paneles, **inversor híbrido** y baterías, conectados a la red.

- **De día:** los paneles abastecen tu consumo y cargan las baterías.
- **De noche:** las baterías alimentan tu casa; la red complementa si hace falta.
- **En un apagón:** el sistema se aísla de la red y las baterías mantienen encendidas las cargas respaldadas.

**Conviene si** quieres ahorrar y además mantener lo esencial funcionando durante los cortes.

## Off Grid: aislado

Paneles, inversor aislado y baterías dimensionadas para tu autonomía, **sin conexión a la red**.

- **De día:** los paneles abastecen la vivienda y recargan las baterías.
- **De noche:** las baterías abastecen la vivienda.
- **En un apagón:** no le afecta, porque no depende de la red.

**Conviene si** la red no llega a tu propiedad o no quieres depender de ella. Requiere un dimensionamiento cuidadoso: todo lo que consumes debe salir del sol y de las baterías, también en los días nublados.

## Comparación rápida

- **Inversión:** On Grid es la menor; Hybrid y Off Grid suman baterías y un inversor más completo.
- **Ahorro en la factura:** On Grid y Hybrid lo reducen; Off Grid elimina la factura porque no hay conexión.
- **Respaldo en apagones:** solo Hybrid y Off Grid.
- **Complejidad del diseño:** crece de On Grid a Off Grid.

## ¿Y si empiezo con On Grid?

Es posible, pero si crees que más adelante querrás respaldo, conviene elegir desde el inicio un **inversor híbrido**: así podrás sumar baterías sin cambiar el equipo principal.

En nuestra [calculadora solar](/calculadora) puedes comparar las tres alternativas con tu planilla y tu ubicación.$blog$, $blog$Energía solar residencial$blog$, $blog$On Grid, Hybrid y Off Grid: diferencias$blog$, $blog$Cómo funciona cada tipo de sistema solar de día, de noche y durante un apagón, y cuál conviene para reducir tu factura o tener respaldo.$blog$),
  ($blog$como-reducir-los-costos-electricos-de-una-empresa$blog$, $blog$Cómo reducir los costos eléctricos de una empresa$blog$, $blog$Entender la planilla por componentes, ordenar el consumo, mejorar la eficiencia y autogenerar: una ruta práctica para bajar el costo de la energía de tu negocio.$blog$, $blog$La energía es un costo operativo que se puede gestionar. Antes de invertir en equipos, conviene entender cómo te factura la distribuidora y dónde se va el consumo.

## 1. Entiende tu planilla por componentes

En las tarifas comerciales e industriales, la factura no depende solo de los kWh. Suele tener varios rubros:

- **Energía:** los kWh que consumes; en algunas tarifas, con precios distintos según la franja horaria.
- **Demanda:** la potencia máxima que registras en el período. Un pico breve puede encarecer toda la factura.
- **Comercialización y otros cargos:** valores fijos o de terceros que se pagan siempre.
- **Factor de potencia:** si es bajo, la distribuidora puede aplicar una penalización.

Saber qué rubro pesa más en tu planilla te indica qué medida tendrá más efecto.

## 2. Mide antes de decidir

Una **auditoría energética** identifica dónde se consume la energía: climatización, refrigeración, motores, iluminación, aire comprimido o procesos. Con medición por circuitos y una curva de carga es posible detectar consumos en horas sin actividad, equipos sobredimensionados y picos evitables.

## 3. Eficiencia: el ahorro más barato

- Iluminación LED con control por horario o presencia.
- Mantenimiento de equipos de climatización y refrigeración.
- Variadores de frecuencia en motores y bombas.
- Eliminación de fugas en aire comprimido.
- Corrección del factor de potencia con bancos de capacitores.

## 4. Gestión de la demanda

Si tu tarifa factura demanda, **escalonar el arranque** de equipos grandes y programar cargas fuera de los picos reduce la potencia máxima registrada. Las baterías también pueden recortar picos, pero solo conviene asumir ese ahorro cuando se evalúa con tus datos de consumo.

## 5. Autogeneración solar

Muchas empresas consumen la mayor parte de su energía de día, cuando el sol produce. Un sistema fotovoltaico sobre la cubierta o el parqueadero reduce la energía que compras a la distribuidora. Ten presente que:

- los cargos fijos se mantienen: **la factura nunca llega a cero**;
- el ahorro se calcula frente a tu facturación real, rubro por rubro;
- el retorno simple es la inversión total dividida para el ahorro del primer año.

## 6. Continuidad operativa

Si los cortes detienen tu operación, el costo real incluye producto perdido y horas sin vender. Un sistema con **almacenamiento** protege las cargas críticas (refrigeración, cajas, servidores) y se puede combinar con la generación solar.

¿Quieres un análisis de tu caso? Conoce nuestras [soluciones comerciales](/soluciones/comercial) e [industriales](/soluciones/industrial), o solicita una [cotización industrial](/cotizacion-industrial).$blog$, $blog$Eficiencia energética$blog$, $blog$Cómo reducir los costos eléctricos de una empresa$blog$, $blog$Energía, demanda y cargos fijos: cómo leer la planilla de tu empresa y qué medidas reducen su costo, de la eficiencia a la autogeneración solar.$blog$),
  ($blog$que-es-un-medidor-bidireccional-y-como-funciona$blog$, $blog$Qué es un medidor bidireccional y cómo funciona$blog$, $blog$El medidor que registra la energía que tomas de la red y la que entregas: cómo funciona, cómo se aplica en la facturación según la Regulación ARCONEL-005/24 y qué trámites implica.$blog$, $blog$Cuando instalas un sistema solar conectado a la red, habrá momentos en que produces más energía de la que consumes. El medidor bidireccional es el equipo que permite contabilizar esa energía.

## Qué es

Un medidor convencional solo registra la energía que **tomas** de la red. Un medidor bidireccional registra por separado:

- la energía que **recibes** de la red, y
- la energía que **entregas** a la red cuando tu sistema produce más de lo que consumes en ese momento.

## Cómo funciona en el día a día

1. De día, tu sistema solar abastece primero tu propio consumo.
2. Si produce más de lo que usas, el excedente sale hacia la red y el medidor lo registra como energía entregada.
3. De noche, o cuando produces menos, tomas energía de la red y el medidor la registra como energía recibida.

Al final del período, la distribuidora compara ambos registros.

## Cómo se aplica en Ecuador

La generación distribuida para autoabastecimiento de consumidores regulados está normada por la **Regulación ARCONEL-005/24** (codificada). En términos generales, para consumidores residenciales y generales sin demanda:

- Si en el mes entregas más energía de la que recibes, la energía facturable es cero y el sobrante queda como **crédito en kWh** para los meses siguientes.
- Si recibes más de la que entregas, la diferencia se descuenta primero de los créditos acumulados.
- Los créditos **se reinician cada 24 meses** desde la puesta en marcha, sin que la distribuidora pague por ellos.
- El cargo de **comercialización se paga siempre**.
- La producción anual del sistema no debe superar tu consumo anual.

En las tarifas con demanda, la demanda y la comercialización se siguen facturando; y en las tarifas con franjas horarias, la energía se compara con un cálculo equivalente según los cargos de cada franja.

Es decir: los excedentes **no se pagan en dinero**; se compensan como energía. Por eso conviene dimensionar el sistema según tu consumo y no sobredimensionarlo.

> Las regulaciones se actualizan. Antes de cada proyecto verificamos la normativa vigente y las condiciones de tu distribuidora.

## Qué trámites implica

Para conectar un sistema a la red con compensación de excedentes se requiere una solicitud ante la distribuidora, la revisión técnica del sistema y el cambio o la habilitación del medidor. Incluimos la gestión del medidor ante la distribuidora en nuestros proyectos conectados a la red.

¿Quieres saber cuánto podrías ahorrar? Calcúlalo con tu planilla en la [calculadora solar](/calculadora).$blog$, $blog$Regulación eléctrica ecuatoriana$blog$, $blog$Qué es un medidor bidireccional y cómo funciona$blog$, $blog$Cómo un medidor bidireccional registra la energía que consumes y la que entregas a la red, y cómo se factura en Ecuador con la Regulación ARCONEL-005/24.$blog$)
) as v(slug, title, excerpt, body_md, category, seo_title, seo_description)
on conflict (slug) do nothing;
select slug, published from blog_posts where slug in ('como-funciona-un-sistema-solar-fotovoltaico', 'como-proteger-tu-hogar-frente-a-los-apagones', 'diferencias-entre-sistemas-on-grid-hybrid-y-off-grid', 'como-reducir-los-costos-electricos-de-una-empresa', 'que-es-un-medidor-bidireccional-y-como-funciona') order by slug;
commit;
