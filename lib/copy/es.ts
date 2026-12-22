import type { CopyKey } from './en';

export const es: Record<CopyKey, string> = {
  'common.back': 'Atrás',
  'common.next': 'Siguiente',
  'common.copy': 'Copiar',
  'common.copied': 'Copiado',
  'common.copyFailed': 'No se pudo copiar. Selecciona el texto.',
  'common.home': 'Inicio',
  'common.retry': 'Reintentar',
  'common.cancel': 'Cancelar',
  'common.close': 'Cerrar',
  'common.loading': 'Cargando',
  'common.language': 'Idioma',
  'common.skip': 'Ir al contenido',
  'common.offline':
    'Tu dispositivo no tiene conexión. La página se pondrá al día cuando vuelva.',
  'common.reconnecting':
    'Intentando conectar con Salus. Deja esta página abierta y se pondrá al día.',
  'common.live': 'Conectado a Salus',
  'common.notLive': 'Todavía sin conexión con Salus',

  'category.general': 'Salud general',
  'category.dermatology': 'Piel',
  'category.respiratory': 'Respiración',
  'category.mental_health': 'Salud mental',
  'urgency.routine': 'Rutina',
  'urgency.urgent': 'Urgente',
  'urgency.emergency': 'Emergencia',

  'landing.title': 'Un médico, aun con mala señal',
  'landing.lede':
    'Responde unas preguntas, espera en la cola y habla por video. Si la conexión empeora, quita la imagen y sigue por voz o por texto.',
  'landing.start': 'Iniciar una consulta',
  'landing.emergency': 'Es una emergencia',
  'landing.doctors': 'Para médicos',
  'landing.navHow': 'Cómo funciona',
  'landing.navQuestions': 'Preguntas',
  'landing.signal': 'Prueba una señal más débil',
  'landing.imageAlt':
    'Estatua de mármol de Higía, la diosa que los romanos llamaban Salus, con una mano levantada',
  'landing.asciiAlt': 'La misma estatua dibujada con caracteres de texto',
  'landing.video': 'Video',
  'landing.sound': 'Sonido',
  'landing.text': 'Texto',
  'landing.terminal': 'Terminal',
  'landing.videoNote':
    'Salus, la diosa romana de la salud, en una imagen de 28 KB. El video en directo necesita mucho más cada minuto.',
  'landing.soundNote':
    'La misma imagen en 242 bytes. Apaga la cámara y la conexión solo tendrá que llevar tu voz.',
  'landing.textNote':
    'Sin imagen. Los mensajes escritos ocupan muy poco y pueden llegar cuando una llamada no puede.',
  'landing.terminalNote':
    'Salus dibujada con unos 3200 caracteres. La aplicación de terminal muestra la consulta como texto simple.',
  'landing.chatPatient': 'La imagen se ha congelado. ¿Todavía ves esto?',
  'landing.chatDoctor': 'Sí, te leo. Sigamos por aquí.',
  'landing.howTitle': 'Cómo es una consulta',
  'landing.how1Title': 'Cuenta qué te pasa',
  'landing.how1Body':
    'Elige de qué se trata, con qué rapidez necesitas ayuda y en qué idioma quieres hablar. Después explícalo con tus palabras. No necesitas una cuenta.',
  'landing.how2Title': 'Espera en la cola',
  'landing.how2Body':
    'Los médicos ven primero las emergencias, luego lo urgente y después lo rutinario. Deja la página abierta y te llevará con el médico cuando llegue tu turno.',
  'landing.how2Status': 'Estás en la cola',
  'landing.how2Known': 'Ningún médico ha abierto tu solicitud todavía.',
  'landing.how3Title': 'Habla con el médico',
  'landing.how3Body':
    'Empieza por video. Puedes pasar a sonido o a texto en cualquier momento de la consulta y volver cuando mejore la señal.',
  'landing.emTitle': '¿Hay peligro? Llama primero',
  'landing.emBody':
    'Salus no avisa a una ambulancia, a la policía ni a un hospital. Si alguien puede estar en peligro, llama a tu número local de emergencias antes de hacer nada aquí.',
  'landing.emLink': 'Números de emergencia y ayuda',
  'landing.dropTitle': 'Si la llamada se corta',
  'landing.dropBody':
    'Tú decides cuándo bajar un paso. Los dos veis los mensajes, estéis en el paso que estéis.',
  'landing.dropStep': 'Paso',
  'landing.dropNeed': 'Qué necesitas',
  'landing.dropHow': 'Cómo llegar',
  'landing.dropVideoNeed': 'Una cámara, un micrófono y una conexión estable',
  'landing.dropVideoHow': 'Todas las consultas empiezan aquí',
  'landing.dropSoundNeed': 'Un micrófono',
  'landing.dropSoundHow': 'Pulsa Sonido durante la consulta',
  'landing.dropTextNeed': 'Solo la página que ya tienes abierta',
  'landing.dropTextHow': 'Pulsa Texto durante la consulta',
  'landing.dropTerminalNeed':
    'Un ordenador con la aplicación de terminal de Salus',
  'landing.dropTerminalHow':
    'Pide a quien lleva los ordenadores de tu clínica que abra tu consulta',
  'landing.faqTitle': 'Antes de empezar',
  'landing.q1': '¿Hay un médico ahora mismo?',
  'landing.a1':
    'Salus no puede prometerlo. No sabe cuántos médicos están conectados ni cuánto vas a esperar. La página de espera te avisa en cuanto un médico abre tu solicitud.',
  'landing.q2': '¿El médico hablará mi idioma?',
  'landing.a2':
    'Salus está en inglés, hindi, español y francés, y el médico ve qué idioma elegiste. No traduce la llamada ni los mensajes.',
  'landing.q3': '¿Qué es el asistente de IA?',
  'landing.a3':
    'Un programa al que puedes hacer preguntas generales de salud mientras esperas. No es un médico, puede equivocarse y no ve tu solicitud ni tu consulta.',
  'landing.q4': '¿Quién puede ver lo que escribo?',
  'landing.a4':
    'Los médicos que miran la cola pueden leer tus respuestas. Cualquiera que tenga el enlace de tu consulta puede abrirla, así que compártelo solo con alguien de confianza.',
  'landing.closeTitle': 'Cuando quieras',
  'landing.closeBody': 'Cuatro preguntas cortas, de una en una.',
  'landing.doctorTitle': '¿Eres médico?',
  'landing.doctorBody':
    'Entra para ver quién espera, con las emergencias arriba.',
  'landing.doctorLink': 'Acceso para médicos',
  'landing.name':
    'Salus significa en latín salud, seguridad y bienestar. También era la diosa romana de las tres cosas.',
  'landing.credit':
    'Estatua: «Hygieia Statue Side Museum», de Blcksprt, CC BY-SA 4.0, vía Wikimedia Commons. Recortada, reducida y redibujada como texto; esas versiones llevan la misma licencia.',

  'patient.title': 'Iniciar una consulta',
  'patient.progress': 'Pregunta {step} de {total}',
  'patient.qCategory': '¿De qué se trata?',
  'patient.categoryHint':
    'Elige lo más parecido. Podrás explicarlo más adelante.',
  'patient.category.general': 'Dolor, fiebre, estómago o cualquier otra cosa',
  'patient.category.dermatology':
    'Una erupción, una herida o un cambio en la piel',
  'patient.category.respiratory': 'Tos, resfriado o dificultad para respirar',
  'patient.category.mental_health': 'Ánimo, preocupación, sueño o estrés',
  'patient.qUrgency': '¿Cuándo necesitas ayuda?',
  'patient.urgencyHint':
    'Los médicos ven primero las emergencias, luego lo urgente y después lo rutinario.',
  'patient.urgency.routine': 'No empeora y puede esperar',
  'patient.urgency.urgent': 'Necesito hablar con alguien pronto',
  'patient.urgency.emergency': 'Alguien puede estar en peligro',
  'patient.emergencyNote':
    'Llama ahora a tu número local de emergencias. Salus no avisa a los servicios de emergencia por ti.',
  'patient.emergencyLink': 'Ver números de emergencia',
  'patient.qDetails': '¿Qué está pasando?',
  'patient.symptoms': 'Explícalo con tus palabras',
  'patient.symptomsHint':
    '¿Cuándo empezó? ¿Qué has notado? Bastan unas palabras.',
  'patient.language': 'Idioma en el que quieres hablar',
  'patient.qReview': 'Revisa y envía',
  'patient.reviewHint': 'Esto es lo que verá el médico.',
  'patient.change': 'Cambiar',
  'patient.changeItem': 'Cambiar: {item}',
  'patient.labelCategory': 'Tema',
  'patient.labelUrgency': 'Rapidez',
  'patient.labelLanguage': 'Idioma',
  'patient.labelSymptoms': 'Qué está pasando',
  'patient.consent':
    'Acepto usar Salus y que los médicos de Salus lean estas respuestas.',
  'patient.send': 'Entrar en la cola',
  'patient.sending': 'Enviando tu solicitud',
  'patient.sendingOffline':
    'Ahora no hay conexión. Deja esta página abierta y tu solicitud se enviará cuando vuelva.',
  'patient.sendFailed':
    'Tu solicitud no se envió. Tus respuestas siguen aquí; inténtalo de nuevo.',
  'patient.draftNote':
    'Tus respuestas se quedan en este dispositivo hasta que las envíes.',
  'patient.error.category': 'Elige de qué se trata',
  'patient.error.urgency': 'Elige con qué rapidez necesitas ayuda',
  'patient.error.symptoms': 'Escribe unas palabras sobre lo que pasa',
  'patient.error.consent': 'Marca la casilla para entrar en la cola',

  'emergency.title': 'Primero, llama',
  'emergency.body':
    'Si alguien puede estar en peligro, llama ahora a tu número local de emergencias. Salus no avisa por ti a una ambulancia, a la policía ni a un hospital.',
  'emergency.call': 'Llamar al {number}',
  'emergency.where112': 'India y la Unión Europea',
  'emergency.where911': 'Estados Unidos, Canadá y México',
  'emergency.where999': 'Reino Unido',
  'emergency.other':
    'En otro país, usa el número que conozcas. Estos enlaces funcionan en un teléfono.',
  'emergency.queueTitle': 'También puedes consultar en Salus',
  'emergency.queueBody':
    'Tu solicitud entra en la cola marcada como emergencia, por encima de las urgentes y las rutinarias. Puede que no haya ningún médico conectado: no esperes respuesta para llamar.',
  'emergency.details': '¿Qué está pasando? (opcional)',
  'emergency.join': 'Entrar en la cola como emergencia',
  'emergency.joining': 'Entrando en la cola',
  'emergency.failed': 'Tu solicitud no se envió. Inténtalo de nuevo.',
  'emergency.assistanceRequested': 'Se solicitó asistencia de emergencia',

  'waiting.title': 'Estás en la cola',
  'waiting.keepOpen':
    'Deja esta página abierta. Te llevará con el médico en cuanto uno abra tu solicitud.',
  'waiting.notOpened': 'Ningún médico ha abierto tu solicitud todavía',
  'waiting.unknown':
    'Salus no puede saber cuánto tardará ni cuántos médicos están conectados.',
  'waiting.order':
    'Los médicos ven primero las emergencias, luego lo urgente y después lo rutinario.',
  'waiting.requestTitle': 'Tu solicitud',
  'waiting.readyTitle': 'Mientras esperas',
  'waiting.ready1':
    'Busca un lugar tranquilo, con luz en la cara y cerca de tu mejor señal.',
  'waiting.ready2':
    'Al empezar la consulta, el navegador pedirá usar la cámara y el micrófono. Elige Permitir.',
  'waiting.ready3': 'Si no quieres o no tienes cámara, puedes escribir.',
  'waiting.openAiChat': 'Preguntar al asistente de IA',
  'waiting.aiNote':
    'Solo información general de salud. No es un médico y puede equivocarse.',
  'waiting.codeTitle': 'Volver más tarde',
  'waiting.codeBody':
    'Si cierras esta página, este enlace te trae de vuelta. Cualquiera que lo tenga puede abrir tu consulta.',
  'waiting.copyLink': 'Copiar enlace de la consulta',
  'waiting.code': 'Código de la consulta',
  'waiting.worse': '¿Empeora? No esperes aquí.',
  'waiting.worseLink': 'Ayuda de emergencia',
  'waiting.opening': 'Un médico está listo. Abriendo tu consulta',
  'waiting.openNow': 'Abrir la consulta',
  'waiting.loading': 'Buscando tu consulta',
  'waiting.missingTitle': 'No encontramos esta consulta',
  'waiting.missingBody':
    'Puede que el enlace esté incompleto. Revísalo o inicia otra consulta.',
  'waiting.endedTitle': 'Esta consulta ha terminado',
  'waiting.endedBody': 'Puedes leer el resumen o iniciar otra consulta.',

  'chat.title': 'Asistente de IA',
  'chat.limits':
    'Es un programa, no un médico. Puede equivocarse y no ve tu consulta. En una emergencia, llama a tu número local de emergencias.',
  'chat.back': 'Volver a la cola',
  'chat.new': 'Nuevo chat',
  'chat.retry': 'Responder otra vez',
  'chat.copy': 'Copiar respuesta',
  'chat.empty': '¿Qué quieres saber?',
  'chat.emptyBody':
    'Haz una pregunta general de salud o empieza con una de estas.',
  'chat.placeholder': 'Escribe tu pregunta',
  'chat.send': 'Enviar',
  'chat.stop': 'Parar',
  'chat.thinking': 'Escribiendo una respuesta',
  'chat.model': 'Versión del asistente',
  'chat.reasoning': 'Cómo llegó a esta respuesta',
  'chat.sources': 'Fuentes',
  'chat.you': 'Tú',
  'chat.error':
    'El asistente no puede responder ahora. Tu lugar en la cola no cambia.',
  'chat.doctorReady': 'Un médico ha abierto tu solicitud.',
  'chat.suggestion.1': 'Tengo síntomas nuevos y no sé qué hacer.',
  'chat.suggestion.2':
    '¿Qué señales de alarma indican que necesito atención urgente?',
  'chat.suggestion.3': 'Ayúdame a entender el resultado de una prueba.',
  'chat.suggestion.4': '¿Qué debo contarle al médico?',

  'summary.title': 'Resumen de la consulta',
  'summary.request': 'Lo que escribió el paciente',
  'summary.notes': 'Notas del médico',
  'summary.noNotes': 'El médico no ha escrito notas en esta consulta.',
  'summary.messages': 'Mensajes',
  'summary.noMessages': 'No se enviaron mensajes en esta consulta.',
  'summary.stillOpen': 'Esta consulta no ha terminado.',
  'summary.return': 'Volver a la consulta',
  'summary.print': 'Imprimir o guardar',
  'summary.new': 'Iniciar otra consulta',
  'summary.queue': 'Volver a la cola',
  'summary.keep':
    'Si te sientes peor o falta algo en las notas, inicia otra consulta. En una emergencia, llama a tu número local de emergencias.',

  'session.title': 'Tu consulta',
  'session.titleDoctor': 'Consulta con un paciente',
  'session.doctor': 'Médico',
  'session.patient': 'Paciente',
  'session.you': 'Tú',
  'session.modes': 'Cómo estáis hablando',
  'session.mode.video': 'Video',
  'session.mode.sound': 'Sonido',
  'session.mode.text': 'Texto',
  'session.mode.terminal': 'Terminal',
  'session.state.starting': 'Encendiendo la cámara y el micrófono',
  'session.state.waiting': 'Esperando a que se conecte el {name}',
  'session.state.connected': 'Conectado con el {name}',
  'session.state.weak': 'Conectado, pero la señal es débil',
  'session.state.offline': 'Tu dispositivo no tiene conexión',
  'session.state.reconnecting': 'Reconectando la llamada',
  'session.state.text': 'Solo texto. La llamada está apagada',
  'session.state.error': 'La llamada no pudo empezar',
  'session.nameDoctor': 'médico',
  'session.namePatient': 'paciente',
  'session.waitingHint':
    'Puedes enviar un mensaje ahora. Lo verá cuando llegue.',
  'session.textingHint':
    'El {name} no está en la llamada, pero te ha escrito. Puedes responder por texto.',
  'session.weakHint': 'Si no os oís, quita la imagen o pasa a texto.',
  'session.useSound': 'Usar solo sonido',
  'session.useText': 'Pasar a texto',
  'session.textHint':
    'Tu cámara y tu micrófono están apagados. Los mensajes siguen llegando a los dos.',
  'session.backToCall': 'Volver a la llamada',
  'session.err.permission':
    'El navegador bloquea la cámara o el micrófono. Permítelos en los ajustes del navegador y reintenta.',
  'session.err.device':
    'No se encontró una cámara o un micrófono que funcione. Prueba solo con sonido o escribe.',
  'session.err.taken':
    'Esta consulta ya está abierta en otra pestaña o dispositivo. Ciérrala allí y reintenta.',
  'session.err.generic':
    'La llamada no pudo empezar. Reintenta o sigue por escrito.',
  'session.cameraRetry': 'No se pudo cambiar la cámara. Reintenta.',
  'session.remoteCameraOff': 'La cámara del {name} está apagada',
  'session.cameraOff': 'Tu cámara está apagada',
  'session.playPaused': 'El navegador pausó la imagen y el sonido.',
  'session.resume': 'Reproducir',
  'session.mute': 'Silenciar',
  'session.unmute': 'Activar',
  'session.muted': 'Estás en silencio',
  'session.cameraStop': 'Apagar cámara',
  'session.cameraStart': 'Encender cámara',
  'session.switching': 'Cambiando',
  'session.reconnect': 'Reconectar',
  'session.end': 'Terminar',
  'session.endTitle': '¿Terminar esta consulta?',
  'session.endBody':
    'Termina para los dos. Los mensajes y las notas quedan en el resumen.',
  'session.endCancel': 'Seguir hablando',
  'session.endedTitle': 'Esta consulta ha terminado',
  'session.endedBody': 'La cámara y el micrófono están apagados.',
  'session.openSummary': 'Leer el resumen',
  'session.messages': 'Mensajes',
  'session.noMessages': 'Todavía no hay mensajes.',
  'session.typeMessage': 'Escribe un mensaje',
  'session.send': 'Enviar',
  'session.sending': 'Enviando',
  'session.notSent': 'No enviado',
  'session.request': 'Solicitud del paciente',
  'session.notes': 'Notas',
  'session.notesHint': 'El paciente puede leer estas notas.',
  'session.notesPlaceholder': 'Hallazgos, consejos y próximos pasos',
  'session.notesSaving': 'Guardando',
  'session.notesSaved': 'Guardado a las {time}',
  'session.notesUnsaved': 'Sin guardar',
  'session.notesFailed': 'Las notas no se guardaron',
  'session.mic': 'Nivel del micrófono',

  'tui.title': 'Abrir la consulta en una terminal',
  'tui.publicRelay':
    'La terminal muestra los mensajes de esta consulta como texto simple. Ejecuta este comando en un ordenador:',
  'tui.noRelay':
    'Hace falta un ordenador con la aplicación de terminal de Salus, que suele instalar el técnico de una clínica. Si no la tienes, elige Texto.',
  'tui.show': 'Mostrar el comando para un técnico',
  'tui.warning':
    'Cualquiera que tenga este comando puede leer y escribir en esta consulta.',

  'doctor.portal': 'Inicio del médico',
  'doctor.signedInAs': 'Sesión de {name}',
  'doctor.waitingNow': 'En espera ahora',
  'doctor.goToQueue': 'Abrir la cola',
  'doctor.logout': 'Cerrar sesión',
  'doctor.queue': 'Cola de pacientes',
  'doctor.queueLine':
    '{count} en espera. El primero de cada grupo llegó antes.',
  'doctor.queueEmptyLine': 'No hay nadie esperando.',
  'doctor.search': 'Buscar en solicitudes o códigos',
  'doctor.noQueue':
    'No hay nadie esperando. Las solicitudes nuevas aparecen aquí solas.',
  'doctor.noMatch': 'Ninguna solicitud coincide con tu búsqueda.',
  'doctor.clear': 'Quitar búsqueda y filtro',
  'doctor.filter': 'Mostrar',
  'doctor.all': 'Todas',
  'doctor.claimJoin': 'Empezar consulta',
  'doctor.claiming': 'Abriendo',
  'doctor.claimGone': 'Otro médico ya abrió esa solicitud.',
  'doctor.claimFailed': 'No se pudo abrir la consulta. Inténtalo de nuevo.',
  'doctor.login': 'Acceso para médicos',
  'doctor.loginBody': 'Los pacientes no necesitan una cuenta.',
  'doctor.patientLink': 'Soy paciente',
  'doctor.email': 'Correo electrónico',
  'doctor.password': 'Contraseña',
  'doctor.passwordHint': 'Al menos 8 caracteres',
  'doctor.showPassword': 'Mostrar contraseña',
  'doctor.loggingIn': 'Entrando',
  'doctor.loginCta': 'Entrar',
  'doctor.toSignup': 'Crear una cuenta de médico',
  'doctor.signup': 'Crear una cuenta de médico',
  'doctor.signupBody':
    'Necesitas el código de autorización de quienes gestionan Salus.',
  'doctor.name': 'Nombre',
  'doctor.authCode': 'Código de autorización',
  'doctor.creating': 'Creando tu cuenta',
  'doctor.createAccount': 'Crear cuenta',
  'doctor.toLogin': 'Ya tengo una cuenta',
  'doctor.error.loginFailed':
    'No se pudo entrar. Revisa el correo, la contraseña y la conexión.',
  'doctor.error.signupFailed':
    'No se pudo crear la cuenta. Revisa tus datos y la conexión.',
  'doctor.error.invalidCode': 'Ese código de autorización no es correcto',

  'error.title': 'Algo falló en esta página',
  'error.body': 'Reintenta. Si sigue pasando, vuelve al inicio.',
  'error.notFoundTitle': 'Esta página no existe',
  'error.notFoundBody': 'El enlace puede ser antiguo o estar incompleto.',
};
