import { CONTACT_EMAIL, LEGAL_OWNER } from "@/lib/site";
export const metadata = {
  title: "Términos y Condiciones | TATAKOA",
};



export default function TerminosPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-3xl font-semibold mb-2">Términos y Condiciones</h1>
      <p className="text-sm text-tatakoa-charcoal/50 mb-10">
        Última actualización: 2 de diciembre de 2026
      </p>

      <div className="prose max-w-none prose-headings:font-semibold prose-a:text-tatakoa-terracotta text-tatakoa-charcoal/80 space-y-6">
        <h2>Acuerdo con nuestros términos legales</h2>
        <p>
          Somos <strong>{LEGAL_OWNER}</strong>, una compañía de responsabilidad
          limitada que opera bajo el nombre comercial <strong>TATAKOA</strong>{" "}
          (&quot;la Empresa&quot;, &quot;nosotros&quot;). Operamos el sitio web{" "}
          <strong>tatakoa.co</strong>, así como cualquier otro producto
          o servicio relacionado que haga referencia a estos Términos
          Legales (colectivamente, los &quot;Servicios&quot;).
        </p>
        <p>
          Puedes contactarnos por correo electrónico en{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> o por
          correo postal a: 5751 Lumley Rd, Durham, NC 27703,
          Estados Unidos.
        </p>
        <p>
          Estos Términos Legales constituyen un acuerdo legalmente
          vinculante entre tú y {LEGAL_OWNER}, relacionado con tu
          acceso y uso de los Servicios. Al acceder a los Servicios,
          declaras que has leído, entendido y aceptado estar sujeto a
          todos estos Términos Legales. SI NO ESTÁS DE ACUERDO CON ELLOS,
          TIENES EXPRESAMENTE PROHIBIDO USAR LOS SERVICIOS Y DEBES
          DISCONTINUAR SU USO DE INMEDIATO.
        </p>
        <p>
          Nos reservamos el derecho de hacer cambios o modificaciones a
          estos Términos Legales en cualquier momento. Te avisaremos de
          cualquier cambio actualizando la fecha de &quot;Última
          actualización&quot;. En algunos casos, cambios por nueva
          funcionalidad, actualizaciones de seguridad, corrección de
          errores, o una orden judicial pueden tomar efecto de inmediato
          tras la notificación; para el resto de cambios, daremos un aviso
          de al menos 30 días antes de que entren en vigor. Es tu
          responsabilidad revisar periódicamente estos Términos Legales
          para mantenerte informado. Tu uso continuado de los Servicios
          después de la fecha en que se publiquen los Términos revisados
          constituye tu aceptación de dichos cambios.
        </p>

        <h2>Tabla de contenido</h2>
        <ul className="text-sm">
          <li>1. Nuestros Servicios</li>
          <li>2. Derechos de propiedad intelectual</li>
          <li>3. Declaraciones del usuario</li>
          <li>4. Actividades prohibidas</li>
          <li>5. Contribuciones generadas por el usuario</li>
          <li>6. Licencia sobre contribuciones</li>
          <li>7. Gestión de los Servicios</li>
          <li>8. Vigencia y terminación</li>
          <li>9. Modificaciones e interrupciones</li>
          <li>10. Ley aplicable</li>
          <li>11. Resolución de disputas</li>
          <li>12. Correcciones</li>
          <li>13. Exención de garantías</li>
          <li>14. Limitación de responsabilidad</li>
          <li>15. Indemnización</li>
          <li>16. Datos del usuario</li>
          <li>17. Comunicaciones y firmas electrónicas</li>
          <li>18. Disposiciones varias</li>
          <li>
            <a href="#reembolsos">19. Compras, licencia y reembolsos de productos digitales</a>
          </li>
          <li>20. Contáctanos</li>
        </ul>

        <h2>1. Nuestros Servicios</h2>
        <p>
          La información provista al usar los Servicios no está destinada
          a distribuirse o usarse en ninguna jurisdicción donde dicha
          distribución o uso contravenga la ley. Las personas que decidan
          acceder a los Servicios desde otras ubicaciones lo hacen por su
          propia iniciativa y son las únicas responsables de cumplir con
          las leyes locales aplicables.
        </p>

        <h2>2. Derechos de propiedad intelectual</h2>
        <h3>Nuestra propiedad intelectual</h3>
        <p>
          Somos los propietarios o licenciatarios de todos los derechos de
          propiedad intelectual en nuestros Servicios, incluyendo el
          código fuente, bases de datos, diseño del sitio, textos,
          fotografías y gráficos (el &quot;Contenido&quot;), así como las
          marcas y logos contenidos ahí (las &quot;Marcas&quot;). Nuestro
          Contenido y Marcas están protegidos por leyes de derechos de
          autor y marcas registradas.
        </p>
        <p>
          El Contenido y las Marcas se proveen &quot;tal cual&quot; para tu
          uso personal, no comercial, únicamente.
        </p>
        <h3>Tu uso de nuestros Servicios</h3>
        <p>
          Sujeto a tu cumplimiento de estos Términos Legales, te otorgamos
          una licencia no exclusiva, intransferible y revocable para
          acceder a los Servicios y descargar o imprimir una copia de
          cualquier porción del Contenido al que hayas accedido
          correctamente, únicamente para tu uso personal y no comercial.
        </p>
        <p>
          Ninguna parte de los Servicios, Contenido o Marcas puede ser
          copiada, reproducida, republicada, subida, distribuida, vendida
          o explotada de cualquier otra forma con fines comerciales sin
          nuestro permiso previo y expreso por escrito. Si deseas hacer
          algún otro uso, contáctanos a{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
        <p>
          Cualquier incumplimiento de estos derechos de propiedad
          intelectual constituirá una violación material de estos Términos
          Legales y tu derecho a usar nuestros Servicios se terminará de
          inmediato.
        </p>
        <h3>Tus aportes</h3>
        <p>
          Al enviarnos directamente cualquier pregunta, comentario,
          sugerencia o idea sobre los Servicios (&quot;Aportes&quot;),
          aceptas cedernos todos los derechos de propiedad intelectual
          sobre dicho Aporte, sin reconocimiento ni compensación para ti.
          Eres el único responsable de tus Aportes, y confirmas que no
          contienen contenido ilegal, difamatorio, obsceno, discriminatorio
          o engañoso.
        </p>

        <h2>3. Declaraciones del usuario</h2>
        <p>Al usar los Servicios, declaras y garantizas que:</p>
        <ul>
          <li>tienes la capacidad legal para aceptar estos Términos Legales;</li>
          <li>no eres menor de edad en la jurisdicción donde resides;</li>
          <li>no accederás a los Servicios por medios automatizados o no humanos, como bots o scripts;</li>
          <li>no usarás los Servicios para ningún propósito ilegal o no autorizado; y</li>
          <li>tu uso de los Servicios no violará ninguna ley o regulación aplicable.</li>
        </ul>
        <p>
          Si proporcionas información falsa, inexacta o incompleta, tenemos
          derecho a suspender o terminar tu cuenta.
        </p>

        <h2>4. Actividades prohibidas</h2>
        <p>
          No puedes acceder ni usar los Servicios para ningún propósito
          distinto al que fueron diseñados. Como usuario de los Servicios,
          te comprometes a no:
        </p>
        <ul>
          <li>Recuperar sistemáticamente datos de los Servicios para crear una base de datos o directorio sin nuestro permiso escrito.</li>
          <li>Engañar o defraudar a otros usuarios, especialmente al intentar obtener información sensible como contraseñas.</li>
          <li>Eludir o interferir con las funciones de seguridad de los Servicios.</li>
          <li>Dañar o desprestigiar, a nuestro juicio, a nosotros y/o a los Servicios.</li>
          <li>Usar información obtenida de los Servicios para acosar, abusar o dañar a otra persona.</li>
          <li>Hacer un mal uso de nuestros canales de soporte o enviar reportes falsos de abuso.</li>
          <li>Usar los Servicios de forma inconsistente con las leyes aplicables.</li>
          <li>Enmarcar o enlazar sin autorización a los Servicios.</li>
          <li>Subir o transmitir virus, troyanos u otro material que interfiera con el uso de los Servicios, incluyendo spam.</li>
          <li>Usar sistemas automatizados como scripts, bots, o herramientas de minería de datos.</li>
          <li>Eliminar avisos de derechos de autor u otros avisos de propiedad de cualquier Contenido.</li>
          <li>Intentar suplantar a otro usuario o persona.</li>
          <li>Subir o transmitir mecanismos de recolección de información como web bugs, cookies ocultas, o &quot;spyware&quot;.</li>
          <li>Interferir o crear una carga indebida sobre los Servicios o las redes conectadas a ellos.</li>
          <li>Acosar, intimidar o amenazar a nuestros empleados o agentes.</li>
          <li>Intentar eludir medidas diseñadas para prevenir o restringir el acceso a los Servicios.</li>
          <li>Copiar o adaptar el software de los Servicios, incluyendo HTML, JavaScript u otro código.</li>
          <li>Descompilar o hacer ingeniería inversa de cualquier parte del software de los Servicios, salvo lo permitido por ley.</li>
          <li>Usar o lanzar cualquier sistema automatizado, como spiders, robots, o lectores fuera de línea, excepto motores de búsqueda estándar.</li>
          <li>Usar un agente de compra para hacer compras a través de los Servicios.</li>
          <li>Recolectar nombres de usuario o correos electrónicos de otros usuarios por medios electrónicos con fines de envío de correo no solicitado.</li>
          <li>Usar los Servicios como parte de un esfuerzo por competir con nosotros o para cualquier empresa comercial que no sea la nuestra.</li>
        </ul>

        <h2>5. Contribuciones generadas por el usuario</h2>
        <p>
          Los Servicios no ofrecen a los usuarios la posibilidad de enviar
          o publicar contenido públicamente en el sitio.
        </p>

        <h2>6. Licencia sobre contribuciones</h2>
        <p>
          Tú y los Servicios acuerdan que podemos acceder, almacenar,
          procesar y usar cualquier información y dato personal que
          proporciones, según tus elecciones (incluyendo configuraciones).
          Al enviarnos sugerencias u otros comentarios sobre los Servicios,
          aceptas que podamos usar y compartir dichos comentarios para
          cualquier propósito sin compensación para ti.
        </p>

        <h2>7. Gestión de los Servicios</h2>
        <p>
          Nos reservamos el derecho, pero no la obligación, de: (1)
          monitorear los Servicios en busca de violaciones a estos
          Términos Legales; (2) tomar acción legal apropiada contra
          quienes violen la ley o estos Términos; (3) restringir o
          deshabilitar el acceso a cualquier parte de los Servicios a
          nuestra sola discreción; y (4) gestionar los Servicios de manera
          que proteja nuestros derechos y propiedad y facilite su
          funcionamiento adecuado.
        </p>

        <h2>8. Vigencia y terminación</h2>
        <p>
          Estos Términos Legales permanecerán en pleno vigor mientras uses
          los Servicios. Nos reservamos el derecho, a nuestra entera
          discreción y sin previo aviso, de negar el acceso y uso de los
          Servicios a cualquier persona por cualquier razón, incluyendo el
          incumplimiento de cualquier declaración, garantía o pacto
          contenido en estos Términos.
        </p>
        <p>
          Si terminamos o suspendemos tu cuenta por cualquier razón, tienes
          prohibido registrar una nueva cuenta bajo tu nombre, un nombre
          falso o el de un tercero.
        </p>

        <h2>9. Modificaciones e interrupciones</h2>
        <p>
          Nos reservamos el derecho de cambiar, modificar o eliminar el
          contenido de los Servicios en cualquier momento a nuestra sola
          discreción, sin previo aviso. No tenemos obligación de mantener
          actualizada la información en los Servicios. No garantizamos que
          los Servicios estarán disponibles en todo momento; podemos
          experimentar problemas técnicos o necesitar realizar
          mantenimiento que resulte en interrupciones, retrasos o errores.
        </p>

        <h2>10. Ley aplicable</h2>
        <p>
          Estos Términos Legales se regirán e interpretarán según las
          leyes de los Estados Unidos y del estado de Maryland.
          {LEGAL_OWNER} y tú acuerdan irrevocablemente que los
          tribunales de Maryland tendrán jurisdicción exclusiva para
          resolver cualquier disputa que surja en relación con estos
          Términos Legales.
        </p>

        <h2>11. Resolución de disputas</h2>
        <h3>Negociaciones informales</h3>
        <p>
          Para agilizar la resolución y controlar el costo de cualquier
          disputa relacionada con estos Términos Legales, ambas partes
          acuerdan intentar primero negociar dicha disputa de manera
          informal durante al menos <strong>30 días</strong> antes de
          iniciar un arbitraje. Dichas negociaciones informales comienzan
          con un aviso por escrito de una parte a la otra.
        </p>
        <h3>Arbitraje vinculante</h3>
        <p>
          Si las partes no logran resolver la disputa mediante negociación
          informal, la disputa se resolverá finalmente mediante arbitraje.
          La sede del arbitraje será el estado de{" "}
          <strong>Maryland, Estados Unidos</strong>. El idioma del
          procedimiento será el inglés. La ley aplicable a estos Términos
          Legales será la ley sustantiva de Maryland, Estados Unidos.
          Acordamos cubrir los honorarios de arbitraje si estos resultan
          excesivos.
        </p>
        <h3>Restricciones</h3>
        <p>
          Las partes acuerdan que cualquier arbitraje se limitará a la
          disputa entre las partes de forma individual. En la máxima
          medida permitida por la ley: (a) ningún arbitraje se unirá con
          otro procedimiento; (b) no existe derecho a que una disputa se
          arbitre de forma colectiva (&quot;class action&quot;); y (c) no
          existe derecho a presentar una disputa en representación del
          público general.
        </p>
        <h3>Excepciones</h3>
        <p>
          Las siguientes disputas no están sujetas a las disposiciones
          anteriores sobre negociación informal y arbitraje: (a) disputas
          relacionadas con la validez de nuestros derechos de propiedad
          intelectual; (b) disputas relacionadas con robo, piratería,
          invasión de privacidad o uso no autorizado; y (c) cualquier
          reclamo de medida cautelar.
        </p>

        <h2>12. Correcciones</h2>
        <p>
          Puede haber información en los Servicios que contenga errores
          tipográficos, imprecisiones u omisiones, incluyendo
          descripciones, precios y disponibilidad. Nos reservamos el
          derecho de corregir dichos errores y actualizar la información
          en cualquier momento, sin previo aviso.
        </p>

        <h2>13. Exención de garantías</h2>
        <p>
          LOS SERVICIOS SE PROPORCIONAN &quot;TAL CUAL&quot; Y &quot;SEGÚN
          DISPONIBILIDAD&quot;. TU USO DE LOS SERVICIOS SERÁ BAJO TU
          PROPIO RIESGO. EN LA MÁXIMA MEDIDA PERMITIDA POR LA LEY,
          RENUNCIAMOS A TODAS LAS GARANTÍAS, EXPRESAS O IMPLÍCITAS, EN
          RELACIÓN CON LOS SERVICIOS, INCLUYENDO GARANTÍAS IMPLÍCITAS DE
          COMERCIABILIDAD E IDONEIDAD PARA UN PROPÓSITO PARTICULAR. NO
          GARANTIZAMOS LA EXACTITUD O INTEGRIDAD DEL CONTENIDO DE LOS
          SERVICIOS NI DE NINGÚN SITIO WEB ENLAZADO A ELLOS, Y NO
          ASUMIREMOS RESPONSABILIDAD POR ERRORES, LESIONES PERSONALES,
          ACCESO NO AUTORIZADO A NUESTROS SERVIDORES, INTERRUPCIONES DE
          TRANSMISIÓN, VIRUS TRANSMITIDOS POR TERCEROS, U OMISIONES EN
          CUALQUIER CONTENIDO. NO RESPALDAMOS NI GARANTIZAMOS NINGÚN
          PRODUCTO O SERVICIO OFRECIDO POR TERCEROS A TRAVÉS DE LOS
          SERVICIOS O DE CUALQUIER SITIO WEB ENLAZADO.
        </p>

        <h2>14. Limitación de responsabilidad</h2>
        <p>
          EN NINGÚN CASO NOSOTROS SEREMOS RESPONSABLES ANTE TI O CUALQUIER
          TERCERO POR DAÑOS DIRECTOS, INDIRECTOS, CONSECUENTES,
          EJEMPLARES, INCIDENTALES, ESPECIALES O PUNITIVOS, INCLUYENDO
          LUCRO CESANTE, PÉRDIDA DE INGRESOS O PÉRDIDA DE DATOS, QUE
          SURJAN DE TU USO DE LOS SERVICIOS. SIN PERJUICIO DE LO ANTERIOR,
          NUESTRA RESPONSABILIDAD HACIA TI POR CUALQUIER CAUSA, EN TODO
          MOMENTO, ESTARÁ LIMITADA AL MONTO PAGADO, SI LO HUBIERA, POR TI
          A NOSOTROS DURANTE EL PERIODO DE SEIS (6) MESES ANTERIORES A
          CUALQUIER CAUSA DE ACCIÓN. CIERTAS LEYES ESTATALES DE EE. UU. NO
          PERMITEN LIMITACIONES SOBRE GARANTÍAS IMPLÍCITAS O LA EXCLUSIÓN
          DE CIERTOS DAÑOS; SI ESTAS LEYES TE APLICAN, ALGUNAS DE LAS
          LIMITACIONES ANTERIORES PODRÍAN NO APLICARTE Y PODRÍAS TENER
          DERECHOS ADICIONALES.
        </p>

        <h2>15. Indemnización</h2>
        <p>
          Aceptas defender, indemnizar y mantenernos indemnes, incluyendo
          nuestros afiliados y empleados, de cualquier pérdida, daño,
          responsabilidad o reclamo, incluyendo honorarios legales
          razonables, que surjan de: (1) tu uso de los Servicios; (2)
          incumplimiento de estos Términos Legales; (3) incumplimiento de
          tus declaraciones y garantías; (4) tu violación de los derechos
          de un tercero; o (5) cualquier acto dañino hacia otro usuario con
          quien te conectaste a través de los Servicios.
        </p>

        <h2>16. Datos del usuario</h2>
        <p>
          Mantendremos ciertos datos que transmitas a los Servicios con el
          propósito de gestionar su desempeño, así como datos relacionados
          a tu uso de los Servicios. Aunque realizamos respaldos rutinarios
          de datos, eres el único responsable de todos los datos que
          transmitas o que se relacionen con tu actividad en los Servicios.
        </p>

        <h2>17. Comunicaciones y firmas electrónicas</h2>
        <p>
          Visitar los Servicios, enviarnos correos electrónicos y
          completar formularios en línea constituyen comunicaciones
          electrónicas. Consientes recibir comunicaciones electrónicas y
          aceptas el uso de firmas, contratos y órdenes electrónicas, y la
          entrega electrónica de avisos, políticas y registros de
          transacciones iniciadas o completadas por nosotros o a través de
          los Servicios.
        </p>

        <h2>18. Disposiciones varias</h2>
        <p>
          Estos Términos Legales y cualquier política publicada por
          nosotros en los Servicios constituyen el acuerdo íntegro entre
          tú y nosotros. Si alguna disposición de estos Términos Legales
          se determina ilegal, nula o inaplicable, dicha disposición se
          considerará separable de estos Términos y no afectará la validez
          de las disposiciones restantes. No existe una relación de
          empresa conjunta, sociedad, empleo o agencia entre tú y nosotros
          como resultado de estos Términos Legales o del uso de los
          Servicios.
        </p>

        {/* BORRADOR — revisar con un abogado antes de publicar. */}
        <h2 id="reembolsos">19. Compras, licencia y reembolsos de productos digitales</h2>
        <p>
          Las guías digitales interactivas se venden en dólares
          estadounidenses (USD) y se pagan a través de Stripe. No
          almacenamos los datos de tu tarjeta. Para comprar necesitas
          una cuenta en tatakoa.co. Tras confirmar el pago, el archivo
          queda disponible de inmediato en la página de confirmación y
          en &quot;Mis compras&quot;, donde puedes volver a descargarlo
          cuando quieras.
        </p>
        <p>
          <strong>Qué incluye cada guía.</strong> Cada guía corresponde
          a una ciudad y a un mes específicos, indicados en su nombre.
          La compra de una guía no incluye las guías de otros meses ni
          de otras ciudades.
        </p>
        <p>
          <strong>Información de terceros.</strong> Las guías reúnen
          eventos, lugares y actividades organizados por terceros. La
          información se revisa al momento de publicar la guía, pero
          las fechas, horarios, precios, disponibilidad y condiciones
          dependen de cada organizador y pueden cambiar o cancelarse
          sin aviso. Te recomendamos confirmar los detalles en el
          enlace oficial de cada plan antes de asistir. No somos
          responsables por cambios, cancelaciones ni por la experiencia
          en eventos de terceros, y estos cambios no dan derecho a
          reembolso.
        </p>
        <p>
          <strong>Guías gratis.</strong> Cuando ofrecemos una guía gratis
          a quienes se suscriben, el enlace de descarga se envía por
          correo, es personal, vence a los 15 días y tiene un número
          limitado de descargas. Las guías gratis no forman parte de
          &quot;Mis compras&quot;.
        </p>
        <p>
          <strong>Licencia de uso.</strong> Cada compra te da una
          licencia personal y no exclusiva para usar el archivo. No
          puedes revenderlo, compartirlo públicamente, redistribuirlo
          ni presentarlo como propio.
        </p>
        <p>
          <strong>Reembolsos.</strong> Como los productos digitales se
          entregan al instante, las ventas son finales. Haremos un
          reembolso o te enviaremos el archivo correcto si: (a) el
          archivo está dañado o no se puede abrir, (b) recibiste un
          producto distinto al que compraste, o (c) se te cobró dos
          veces por el mismo producto. Escríbenos a{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> dentro
          de los 14 días siguientes a la compra, con el email usado y
          una descripción del problema.
        </p>

        <h2>20. Contáctanos</h2>
        <p>
          Para resolver una queja sobre los Servicios o recibir más
          información sobre su uso, contáctanos en:
        </p>
        <p>
          {LEGAL_OWNER}
          <br />
          5751 Lumley Rd
          <br />
          Durham, NC 27703
          <br />
          United States
          <br />
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </p>
      </div>

      <p className="text-xs text-tatakoa-charcoal/40 mt-12 pt-6 border-t border-black/5">
        Estos Términos y Condiciones fueron elaborados con base en la
        plantilla del{" "}
        
        <a  href="https://termly.io/products/terms-and-conditions-generator/"
          target="_blank"
          rel="noopener noreferrer"
          className="underline"
        >
          Generador de Términos y Condiciones de Termly
        </a>
        .
      </p>
    </div>
  );
}