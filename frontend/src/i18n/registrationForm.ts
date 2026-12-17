import type { Locale } from './config';

/*
 * Textos do questionário da etapa 3 da página de cadastro
 * (components/register/RegistrationProfileForm.tsx). As regras e as mensagens
 * de erro continuam vindo de memberForm.ts, as mesmas do painel.
 */
export interface RegistrationFormTranslations {
  photo: string;
  selectImage: string;
  changeImage: string;
  removeImage: string;
  photoHint: string;
  photoInvalid: string;
  name: string;
  namePlaceholder: string;
  birthDate: string;
  sex: string;
  male: string;
  female: string;
  status: string;
  statusHelp: string;
  current: string;
  former: string;
  chooseToContinue: string;
  continueBelow: string;
  optional: string;
  category: { title: string; help: string };
  researcherStage: string;
  advisor: { title: string; help: string; none: string };
  researchArea: { title: string; help: string; placeholder: string; examples: string };
  bio: { title: string; helpCurrent: string; helpFormer: string; placeholder: string; counter: string };
  period: { title: string; help: string; from: string; to: string };
  academicBackground: { title: string; help: string; placeholder: string };
  english: {
    title: string;
    helpCurrent: string;
    helpFormer: string;
    toggle: string;
    researchArea: string;
    academicBackground: string;
    bio: string;
    remaining: string;
  };
  links: { title: string; help: string; add: string; remove: string; field: string };
  cancel: string;
}

export const registrationFormTranslations: Record<Locale, RegistrationFormTranslations> = {
  'pt-BR': {
    photo: 'Foto',
    selectImage: 'Selecionar imagem',
    changeImage: 'Trocar imagem',
    removeImage: 'Remover imagem escolhida',
    photoHint: 'Formato: JPG ou PNG. Limite: 5 MB.',
    photoInvalid: 'Escolha uma imagem JPG ou PNG de até 5 MB.',
    name: 'Nome completo',
    namePlaceholder: 'Digite seu nome completo',
    birthDate: 'Data de nascimento',
    sex: 'Sexo',
    male: 'Masculino',
    female: 'Feminino',
    status: 'Situação no Inovisão',
    statusHelp: 'Os próximos campos mudam conforme a opção escolhida.',
    current: 'Integrante ativo',
    former: 'Ex-integrante',
    chooseToContinue: 'Selecione uma das opções acima para prosseguir com o cadastro.',
    continueBelow: 'Continue preenchendo seu cadastro abaixo',
    optional: 'Opcional',
    category: { title: 'Função', help: 'Selecione a função que você exerce no Inovisão.' },
    researcherStage: 'Etapa de pesquisa',
    advisor: {
      title: 'Orientador',
      help: 'Quem orienta você no Inovisão. É essa pessoa que recebe o seu cadastro para analisar.',
      none: 'Não sei ou não tenho orientador',
    },
    researchArea: {
      title: 'Áreas de Atuação / Pesquisa',
      help:
        'Informe sua principal área de atuação ou pesquisa, considerando seus conhecimentos, experiências e interesses profissionais ou acadêmicos. Caso possua mais de uma área de destaque, você poderá informar *até duas*, separadas por “e”. *Inicie as palavras principais com letra maiúscula*, mantendo artigos, preposições e conjunções em minúsculas (de, da, do, das, dos, e, em e para).\nPrefira termos curtos, claros e objetivos que representem suas principais áreas de atuação.',
      placeholder: 'Ex.: Visão Computacional e Aprendizado de Máquina',
      examples: 'Ver exemplos de áreas',
    },
    bio: {
      title: 'Sobre',
      helpCurrent:
        'Conte brevemente sobre sua trajetória acadêmica e profissional, formação, áreas de atuação ou principais interesses de pesquisa, temas com os quais trabalha ou estuda atualmente, conte um pouquinho sobre você do seu jeito e com suas preferências!\nPrefira uma descrição curta, objetiva e profissional.',
      helpFormer:
        'Conte brevemente sobre sua trajetória acadêmica e profissional, formação, áreas de atuação ou principais interesses de pesquisa, temas com os quais trabalhou no Inovisão, conte um pouquinho sobre você do seu jeito e com suas preferências!\nPrefira uma descrição curta, objetiva e profissional.',
      placeholder: 'Escreva sobre você...',
      counter: '{count} / {max} caracteres',
    },
    period: { title: 'Período no Inovisão', help: 'Informe o período em que você fez parte do Inovisão.', from: 'De', to: 'Até' },
    academicBackground: {
      title: 'Formação Acadêmica',
      // Trechos entre *asteriscos* aparecem em negrito.
      help: 'Informe sua formação acadêmica, em andamento ou concluída. *Para cursos de graduação, indique apenas o nome do curso*. Para formações de pós-graduação, especifique o nível (Especialização, Mestrado ou Doutorado) e a respectiva área de formação.\nCaso possua mais de uma formação, você pode informá-las separadas por “e” ou optar por mencionar apenas sua formação mais recente.',
      placeholder: 'Ex.: Doutorado em Inteligência Artificial',
    },
    english: {
      title: 'Versão em inglês',
      helpCurrent:
        'Caso não queira que a tradução do seu “Sobre” e das suas “Áreas de Atuação / Pesquisa” seja feita automaticamente pelo site, você pode escrever sua própria versão em inglês, da sua forma.',
      helpFormer:
        'Caso não queira que a tradução do seu “Sobre” e da sua “Formação Acadêmica” seja feita automaticamente pelo site, você pode escrever sua própria versão em inglês, da sua forma.',
      toggle: 'Adicionar versão em inglês',
      researchArea: 'Áreas de atuação / pesquisa (inglês)',
      academicBackground: 'Formação acadêmica (inglês)',
      bio: 'Sobre (inglês)',
      remaining: '{count} caracteres restantes',
    },
    links: {
      title: 'Links',
      help:
        'Adicione até 6 links de sua preferência, como LinkedIn, Lattes, Instagram, GitHub, ORCID, site pessoal ou outras páginas profissionais e acadêmicas relevantes.\nInsira apenas links que deseje exibir publicamente em seu perfil.',
      add: 'Adicionar outro link',
      remove: 'Remover link',
      field: 'Link',
    },
    cancel: 'Cancelar',
  },
  en: {
    photo: 'Photo',
    selectImage: 'Select image',
    changeImage: 'Change image',
    removeImage: 'Remove selected image',
    photoHint: 'Format: JPG or PNG. Limit: 5 MB.',
    photoInvalid: 'Choose a JPG or PNG image up to 5 MB.',
    name: 'Full name',
    namePlaceholder: 'Enter your full name',
    birthDate: 'Date of birth',
    sex: 'Sex',
    male: 'Male',
    female: 'Female',
    status: 'Status at Inovisão',
    statusHelp: 'The next fields change according to the option you choose.',
    current: 'Active member',
    former: 'Former member',
    chooseToContinue: 'Select one of the options above to continue your registration.',
    continueBelow: 'Keep filling in your registration below',
    optional: 'Optional',
    category: { title: 'Role', help: 'Select the role you hold at Inovisão.' },
    researcherStage: 'Research stage',
    advisor: {
      title: 'Advisor',
      help: 'Who advises you at Inovisão. This person receives your registration for review.',
      none: 'I do not know or have no advisor',
    },
    researchArea: {
      title: 'Areas of Practice / Research',
      help:
        'Enter your main area of practice or research, based on your knowledge, experience and professional or academic interests. If you have more than one prominent area, you can enter *up to two*, separated by “and”. *Capitalize the main words*, keeping articles, prepositions and conjunctions lowercase (of, the, and, in and for).\nPrefer short, clear and precise terms that represent your main areas of practice.',
      placeholder: 'E.g.: Computer Vision and Machine Learning',
      examples: 'See example areas',
    },
    bio: {
      title: 'About',
      helpCurrent:
        'Briefly describe your academic and professional journey, education, areas of practice or main research interests, and what you currently work on or study. Tell us a little about yourself in your own way!\nPrefer a short, objective and professional description.',
      helpFormer:
        'Briefly describe your academic and professional journey, education, areas of practice or main research interests, and what you worked on at Inovisão. Tell us a little about yourself in your own way!\nPrefer a short, objective and professional description.',
      placeholder: 'Write about yourself...',
      counter: '{count} / {max} characters',
    },
    period: { title: 'Time at Inovisão', help: 'Tell us when you were part of Inovisão.', from: 'From', to: 'To' },
    academicBackground: {
      title: 'Academic Background',
      help: 'Enter your academic background, in progress or completed. *For undergraduate programs, give only the name of the program*. For graduate degrees, specify the level (Specialization, Master’s or Doctorate) and the field of study.\nIf you have more than one degree, you can separate them with “and” or mention only your most recent one.',
      placeholder: 'E.g.: Doctorate in Artificial Intelligence',
    },
    english: {
      title: 'English version',
      helpCurrent:
        'If you do not want your “About” and your “Areas of Practice / Research” to be translated automatically by the site, you can write your own English version, your way.',
      helpFormer:
        'If you do not want your “About” and your “Academic Background” to be translated automatically by the site, you can write your own English version, your way.',
      toggle: 'Add English version',
      researchArea: 'Areas of practice / research (English)',
      academicBackground: 'Academic background (English)',
      bio: 'About (English)',
      remaining: '{count} characters remaining',
    },
    links: {
      title: 'Links',
      help:
        'Add up to 6 links of your choice, such as LinkedIn, Lattes, Instagram, GitHub, ORCID, a personal website or other relevant professional and academic pages.\nOnly include links you want displayed publicly on your profile.',
      add: 'Add another link',
      remove: 'Remove link',
      field: 'Link',
    },
    cancel: 'Cancel',
  },
};
