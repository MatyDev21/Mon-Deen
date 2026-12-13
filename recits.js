'use strict';
/* Titres et références des passages par prophète : [titre, "", références, passage principal]. */
const RECITS = [
/* Adam */ [
['La création et l’honneur fait à Adam', '', '2:30-33', '2:30-32'],
['Le refus d’Iblis', '', '2:34 7:11-18', '7:12-13'],
['Le jardin et l’arbre', '', '7:19-22 20:117-121', '7:20-22'],
['Le repentir et la descente sur terre', '', '7:23-25 2:36-38', '7:23']
],
/* Idris */ [
['Un prophète véridique', '', '19:56-57 21:85-86', '19:56-57']
],
/* Nouh */ [
['Un appel de près de mille ans', '', '29:14 71:1-23', '71:5-9'],
['L’arche', '', '11:25-39', '11:36-38'],
['Le déluge et le fils de Nouh', '', '11:40-48', '11:42-44']
],
/* Houd */ [
['Le peuple des ‘Ad', '', '7:65-72 11:50-57 26:123-138', '11:50-52'],
['Le vent', '', '46:24-25 69:6-8 11:58-60', '69:6-8']
],
/* Salih */ [
['Le peuple de Thamoud', '', '7:73-76 11:61-63', '11:61-62'],
['La chamelle, un signe', '', '7:77-79 11:64-68 26:155-157 27:48-53', '11:64-65']
],
/* Ibrahim */ [
['La recherche et l’appel', '', '6:74-79 19:41-48', '19:41-45'],
['Les idoles brisées et le feu', '', '21:51-70', '21:66-69'],
['L’ami d’Allah et la Kaaba', '', '2:258 14:37 2:127-129 4:125 29:26', '2:127-128'],
['L’épreuve du sacrifice', '', '37:99-111', '37:102-107']
],
/* Lout */ [
['Un appel à la pureté', '', '29:26-30 7:80-82', '7:80-82'],
['La délivrance', '', '11:77-83', '11:81-82']
],
/* Ismaïl */ [
['Fidèle à sa promesse', '', '14:37 2:125-129 19:54-55', '19:54-55'],
['Le fils de l’épreuve', '', '37:101-113', '37:102']
],
/* Ishaq */ [
['Une naissance annoncée', '', '11:69-73 37:112-113 51:24-30', '11:71-73']
],
/* Yaqoub */ [
['Le testament de la foi', '', '2:132-133', '2:133'],
['La belle patience', '', '12:18 12:83-87 12:93-96', '12:86-87']
],
/* Youssouf */ [
['Le rêve et le puits', '', '12:4-20', '12:4-5'],
['La tentation et la prison', '', '12:21-42', '12:33-34'],
['Le rêve du roi', '', '12:43-57', '12:47-49'],
['Les retrouvailles et le pardon', '', '12:58-101', '12:90-92']
],
/* Chouayb */ [
['La justice dans le commerce', '', '11:84-88 7:85-87', '11:84-85'],
['La fin des négateurs', '', '7:88-93 11:94-95 26:176-189', '11:94']
],
/* Ayyoub */ [
['La patience dans l’épreuve', '', '21:83-84 38:41-44', '38:41-44']
],
/* Dhoul-Kifl */ [
['Parmi les meilleurs', '', '21:85-86 38:48', '38:48']
],
/* Moussa */ [
['Sauvé des eaux', '', '28:3-13', '28:7'],
['La fuite à Madyan', '', '28:14-28', '28:23-24'],
['L’appel au Mont', '', '20:9-36', '20:11-14'],
['Face à Pharaon', '', '20:42-79 7:130-136 26:52-66', '26:61-63'],
['La Torah, le veau et l’errance', '', '7:142-154 20:83-98 5:20-26 18:60-82', '7:143']
],
/* Haroun */ [
['Le soutien de son frère', '', '20:29-36 28:34-35 19:53', '28:34-35'],
['L’épreuve du veau', '', '7:150-151 20:90-94', '20:90-94']
],
/* Daoud */ [
['Le jeune vainqueur', '', '2:246-251 4:163', '2:251'],
['Le roi juste et reconnaissant', '', '21:78-80 34:10-11 38:17-26', '38:26']
],
/* Soulayman */ [
['Un royaume hors du commun', '', '27:15-19 34:12-13 38:35-39 2:102', '27:18-19'],
['La reine de Saba', '', '27:20-44', '27:29-31'],
['Sa mort', '', '34:14', '34:14']
],
/* Ilyas */ [
['Contre le culte de Baal', '', '6:85 37:123-132', '37:123-126']
],
/* Al-Yasa */ [
['Parmi les élus', '', '6:86 38:48', '6:86']
],
/* Younous */ [
['Le départ et le grand poisson', '', '21:87-88 37:139-144', '21:87-88'],
['Un peuple qui a cru', '', '37:145-148 10:98', '10:98']
],
/* Zakariya */ [
['Une prière discrète', '', '3:37-41 19:2-11 21:89-90', '19:3-7']
],
/* Yahya */ [
['La sagesse dès l’enfance', '', '3:39 19:7 19:12-15', '19:12-15']
],
/* Issa */ [
['Maryam et la naissance', '', '19:16-33 3:45-47', '19:29-33'],
['Sa mission et ses signes', '', '3:48-53 5:110-115 61:6', '3:49'],
['Élevé auprès d’Allah', '', '4:157-158 4:171 5:116-118 3:59', '4:157-158']
],
/* Muhammad */ [
['L’orphelin et la révélation', '', '93:3-8 96:1-5', '96:1-5'],
['La Mecque : l’appel et la patience', '', '74:1-7 15:94-99 68:1-4 17:1', '68:1-4'],
['L’Hégire et Médine', '', '8:30 9:40 3:123 33:9-27 48:1 9:25-26', '9:40'],
['Le Sceau des prophètes', '', '33:40 21:107 5:3 3:144', '33:40']
]
];
