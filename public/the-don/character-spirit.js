// A fictional, role-independent narrative state for the coalition across the nine episodes.
// These values describe story behavior. They cannot establish consciousness or anyone's real beliefs.
const INITIAL = Object.freeze({conviction:65,courage:60,hope:60});
const clamp = value => Math.min(100,Math.max(0,value));
const trait = (value,fallback) => typeof value==='number'&&Number.isFinite(value)?clamp(value):fallback;

export function spiritValues(value){
  return {
    conviction:Math.round(trait(value?.conviction,INITIAL.conviction)),
    courage:Math.round(trait(value?.courage,INITIAL.courage)),
    hope:Math.round(trait(value?.hope,INITIAL.hope))
  };
}

export function createSpirit(saved){
  return spiritValues(saved);
}

export function spiritStance(spirit){
  const {conviction,courage,hope}=spiritValues(spirit);
  if(Math.min(conviction,courage,hope)<40)return 'Strained';
  if(Math.min(conviction,courage,hope)>=70)return 'Resolute';
  return 'Steadfast';
}

export function observeSpirit(spirit,{dt,progress,proximity,strained,down,recovered}){
  const together=proximity<5,isolated=proximity>12;
  const courageRate=together&&!down?(strained?.24:.05):isolated&&strained?-.18:0;
  const hopeRate=strained||down?-.65:isolated?-.24:together?.12:0;
  // Commitment builds through completed objectives. Courage reflects staying present
  // through difficulty; hope responds to fellowship and actual recovery.
  spirit.conviction=clamp(spirit.conviction+Math.min(6,progress*2.5)+(recovered?3:0)-dt*(isolated?.14:0));
  spirit.courage=clamp(spirit.courage+dt*courageRate+(recovered?5:0));
  spirit.hope=clamp(spirit.hope+Math.min(9,progress*4)+(recovered?10:0)+dt*hopeRate);
}

const CHAPTER = {
  ally:[
    'Those survivors have names and families. That is our reason for being here.',
    'I could leave this valley. I made a promise to the people who cannot leave yet.',
    'The truth is worth the walk. Once the records are safe, people can decide for themselves.',
    'Our witness is taking a remarkable risk. We have a responsibility to bring them home.',
    'Let us protect the record. People will need it when they start rebuilding.',
    'The volunteers keep showing up. I have tremendous respect for that kind of courage.',
    'Picture the families together again. That is what I am keeping in mind.',
    'I have faith that this place can grow again. Let us give the gardeners their chance.',
    'When the machines fall silent, the people get to write the next chapter. That is the promise.'
  ],
  don:[
    'Every survivor is somebody\'s family. We have a purpose here.',
    'We chose to stay, sir. We owe it to the relief workers to finish this.',
    'Each record we recover gives the people another chance to know the truth.',
    'The witness put their trust in us. I intend to honor it.',
    'One day someone will read this archive and understand what the people endured.',
    'The volunteers are still here. Their example gives me courage.',
    'The thought of families reuniting keeps me going.',
    'I have faith that the garden can take root again. We can help make room for that future.',
    'The coalition came to give the people their future back. We can keep that promise.'
  ]
};
const REFLECTIONS = {
  ally:{
    Strained:['I have had better days. I still believe we can get through this together.','Take a moment. Our purpose will still be here when we catch our breath.'],
    Steadfast:['I believe in the promise we made. Every person we help gives it meaning.','Faith and patience get tested out here. Let us keep doing our part.'],
    Resolute:['We have seen what people can do when they look out for each other. I will remember that.','We made a commitment, and we have earned a little more hope along the way.']
  },
  don:{
    Strained:['I am tired too, sir. We can take a breath and keep faith with the people waiting for us.','The work has been hard. I am glad we have one another.'],
    Steadfast:['I still believe in our purpose. The next person we help is worth the effort.','Courage comes a little easier when the team stays together.'],
    Resolute:['We have kept the promise through every difficult moment. That is something to carry forward.','I have more hope now because of what the coalition accomplished together.']
  }
};
export const SPIRIT_LINE_COUNT=Object.values(CHAPTER).flat().length+
  Object.values(REFLECTIONS).flatMap(bank=>Object.values(bank).flat()).length;

export function spiritCandidates(episode,mode,stance){
  const role=mode==='don'?'don':'ally';
  const chapter={id:role+'-purpose-'+episode,text:CHAPTER[role][episode-1]};
  const current=REFLECTIONS[role][stance].map((text,i)=>({id:role+'-'+stance+'-'+i,text}));
  return stance==='Strained'?[...current,chapter]:[chapter,...current];
}
