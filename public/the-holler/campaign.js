/* Scene-specific decisions, inventory art and rune orders. */
export const choices={
4:{prompt:'The stray cannot make it out alone. Do you stop to lead it away from the cave, or keep searching for Sarah?',mercy:'Guide the stray to shelter',selfish:'Leave the stray behind',yes:'NARRATOR|Go on. I will get her.',no:'VOICE|One more thing left behind.',cost:5,loss:13},
10:{prompt:'The pawnshop offers you the wallet Sarah took, and a pile of cash that belongs to other souls.',mercy:'Return the stolen wallet',selfish:'Keep the offerings',yes:'NARRATOR|It does not belong to me.',no:'SATAN|You know the price of everything.',cost:7,loss:15},
16:{prompt:'A stranger is trapped behind the grate. The exit is open, but freeing them will cost you precious time.',mercy:'Open the grate',selfish:'Take the shortcut',yes:'CAPTIVE|I thought nobody could hear me.',no:'VOICE|You heard them. You left.',cost:9,loss:18},
23:{prompt:'Sarah offers you a bargain: abandon a soul in her place and she can walk free.',mercy:'Refuse the bargain',selfish:'Accept the bargain',yes:'NARRATOR|I am not buying anyone with a soul.',no:'SATAN|Now you understand the trade.',cost:8,loss:20},
28:{prompt:'A captive asks only to remember a name. Free them even if the keeper returns?',mercy:'Release the captive',selfish:'Keep walking',yes:'CAPTIVE|I remember now.',no:'VOICE|Another name erased.',cost:10,loss:16},
35:{prompt:'You hear a living voice from beneath the furnace. A quick exit is within reach.',mercy:'Pull them out of the smoke',selfish:'Escape alone',yes:'CAPTIVE|You came back.',no:'SATAN|How easily you abandon them.',cost:12,loss:18},
41:{prompt:'The same stray waits at the crossing. The road is clear for only a moment.',mercy:'Guide the dog across',selfish:'Leave it in the rain',yes:'NARRATOR|Not this time.',no:'VOICE|It remembers.',cost:5,loss:12},
44:{prompt:'A trapped soul floats beneath the pool. Free it or absorb its strength for the fight ahead.',mercy:'Release the soul',selfish:'Take its strength',yes:'CAPTIVE|You let me go.',no:"SATAN|Take what isn't yours.",cost:8,loss:22},
51:{prompt:'Sarah finally admits that she cannot escape by herself. The Holler offers you a way out without her.',mercy:'Give Sarah a chance to leave',selfish:'Bargain for yourself',yes:'SARAH|I did not think you would come back.',no:'SATAN|The deal is yours.',cost:10,loss:24}
};
export const relicNames={
5:['Torn pink sneaker','Drag mark clue'],11:['Bent brass key','Rusty ward key','Iron cage key'],15:['Pantry lamp','Frosted lamp','Emergency lamp'],20:['Motel room key','Broken mirror shard','Memory slip'],25:['Cell key','Archive tag','Last key'],29:['Passage lamp','Calcite gallery light','Descent lantern'],33:['Cup foot','Cracked cup rim','Bronze handle'],38:['Voicemail fragment','Lost telephone','Last street message'],52:['Memory','Mercy','Resolve']
};
export function runeSequence(seed){let a=[0,1,2,3,4,5],x=seed>>>0;for(let i=5;i>0;i--){x=(Math.imul(x,1664525)+1013904223)>>>0;let j=x%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
