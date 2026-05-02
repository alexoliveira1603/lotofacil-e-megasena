let config={nome:'megasena',qtd:6,max:60};
let cacheRanking={};

// mudar loteria
function mudarLoteria(nome,qtd,max){
config={nome,qtd,max};
cacheRanking={};

let html='';
for(let i=0;i<qtd;i++){
html+=`<input type="number">`;
}
document.getElementById('inputs').innerHTML=html;
}

// ranking
async function getRanking(){

if(cacheRanking[config.nome]){
return cacheRanking[config.nome];
}

let resp=await fetch(`https://loteriascaixa-api.herokuapp.com/api/${config.nome}`);
let data=await resp.json();

let freq={};

data.slice(0,100).forEach(c=>{
(c.dezenas||c.listaDezenas).forEach(n=>{
n=parseInt(n);
freq[n]=(freq[n]||0)+1;
});
});

let ranking=Object.entries(freq)
.sort((a,b)=>b[1]-a[1])
.map(r=>parseInt(r[0]));

cacheRanking[config.nome]=ranking;

return ranking;
}

// jogo inteligente
async function jogoBase(){
let ranking=await getRanking();

let nums=[];

while(nums.length<config.qtd){

let n;

if(Math.random()<0.7){
n=ranking[Math.floor(Math.random()*15)];
}else{
n=Math.floor(Math.random()*config.max)+1;
}

if(!nums.includes(n)) nums.push(n);
}

return nums.sort((a,b)=>a-b);
}

// gerar
async function gerarInteligente(){
let jogos=[];
for(let i=0;i<10;i++){
jogos.push(await jogoBase());
}
mostrar(jogos);
}

// mostrar
function mostrar(jogos){
window.jogosAtuais=jogos;

let html='';
jogos.forEach(j=>{
html+=`<p>${j.join(', ')}</p>`;
});
document.getElementById('resultado').innerHTML=html;
}

// IA
async function IA(){

let pop=[];
for(let i=0;i<20;i++) pop.push(await jogoBase());

let evolucao=[];

for(let g=0;g<6;g++){

let avaliados=simular(pop).sort((a,b)=>b.score-a.score);

evolucao.push(avaliados[0].score);

let melhores=avaliados.slice(0,10).map(a=>a.jogo);
let nova=[...melhores];

while(nova.length<20){

let a=melhores[Math.floor(Math.random()*melhores.length)];
let b=melhores[Math.floor(Math.random()*melhores.length)];

let filho=[...new Set([...a.slice(0,3),...b.slice(3)])];

while(filho.length<config.qtd){
let n=Math.floor(Math.random()*config.max)+1;
if(!filho.includes(n)) filho.push(n);
}

nova.push(filho.sort((a,b)=>a-b));
}

pop=nova;
}

let final=simular(pop).sort((a,b)=>b.score-a.score).slice(0,10);

salvar(final);
grafico(evolucao);
mostrar(final.map(f=>f.jogo));
}

// simulação
function simular(jogos){
return jogos.map(j=>{
let score=0;
for(let i=0;i<200;i++){
let sorteio=[];
while(sorteio.length<config.qtd){
let n=Math.floor(Math.random()*config.max)+1;
if(!sorteio.includes(n)) sorteio.push(n);
}
let acertos=j.filter(n=>sorteio.includes(n)).length;
score+=acertos;
}
return {jogo:j,score:score/200};
});
}

// números quentes
async function numerosQuentes(){

let ranking=await getRanking();

let html="<h3>🔥 Mais sorteados</h3>";

ranking.slice(0,10).forEach(n=>{
html+=`<p>${n}</p>`;
});

document.getElementById('resultado').innerHTML=html;
}

// gráfico
let chart;
function grafico(dados){
if(chart) chart.destroy();

chart=new Chart(document.getElementById('grafico'),{
type:'line',
data:{
labels:dados.map((_,i)=>i),
datasets:[{data:dados}]
}
});
}

// histórico
function salvar(jogos){
let h=JSON.parse(localStorage.getItem('hist'))||[];

h.unshift({
data:new Date().toLocaleString(),
jogos:jogos.map(j=>j.jogo)
});

localStorage.setItem('hist',JSON.stringify(h));
carregarHist();
}

function carregarHist(){
let h=JSON.parse(localStorage.getItem('hist'))||[];
let html='';
h.forEach(i=>{html+=`<p>${i.data}</p>`;});
document.getElementById('historico').innerHTML=html;
}

// TXT
function exportar(){

let h=JSON.parse(localStorage.getItem('hist'))||[];
if(h.length===0){alert("Nada");return;}

let texto="RELATORIO IA\n\n";

h.forEach(i=>{
texto+=i.data+'\n';
i.jogos.forEach(j=>{
texto+=j.join(', ')+'\n';
});
texto+='\n';
});

let blob=new Blob([texto],{type:"text/plain"});
let a=document.createElement("a");
a.href=URL.createObjectURL(blob);
a.download="relatorio.txt";
a.click();
}

// PDF (CORRIGIDO)
function exportarPDF(){

let h=JSON.parse(localStorage.getItem('hist'))||[];

if(h.length===0){
alert("Nenhum dado");
return;
}

if(!window.jspdf){
alert("Erro PDF");
return;
}

const { jsPDF } = window.jspdf;

let doc = new jsPDF();
let y = 10;

doc.text("RELATORIO LOTERIAS PRO",10,y);
y+=10;

h.forEach(i=>{
doc.text(i.data,10,y); y+=6;

i.jogos.forEach(j=>{
doc.text(j.join(', '),10,y);
y+=5;

if(y>280){
doc.addPage();
y=10;
}
});
y+=5;
});

doc.save("loterias.pdf");
}

// WhatsApp
function compartilharWhats(){

let h=JSON.parse(localStorage.getItem('hist'))||[];
if(h.length===0){alert("Nada");return;}

let texto="Jogos IA:\n\n";

h[0].jogos.forEach(j=>{
texto+=j.join(', ')+'\n';
});

window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`);
}

// conferência
async function conferenciaPremium(){

if(!window.jogosAtuais){alert("Gere jogos");return;}

let resp=await fetch(`https://loteriascaixa-api.herokuapp.com/api/${config.nome}/latest`);
let data=await resp.json();

let dezenas=data.dezenas.map(n=>parseInt(n));

let html=`<h3>${dezenas.join(', ')}</h3>`;

window.jogosAtuais.forEach(j=>{

let acertos=j.filter(n=>dezenas.includes(n));

let linha=j.map(n=>`<span class="bola ${acertos.includes(n)?'acerto':''}">${n}</span>`).join('');

html+=`<div>${linha}<br>${acertos.length} acertos</div>`;
});

document.getElementById('resultado').innerHTML=html;
}

// init
mudarLoteria('megasena',6,60);
carregarHist();