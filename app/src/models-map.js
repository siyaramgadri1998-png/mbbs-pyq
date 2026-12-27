// Which small 3D object stands for a subject, and one per chapter in the order of data.json.
export const SUBJECT_MODEL = { anat: 'bone', physio: 'heart', biochem: 'dna', patho: 'cell', micro: 'bacterium', pharma: 'capsule', ophthal: 'eye', ent: 'ear', fmt: 'fingerprint', psm: 'globe' };
const LIST = {
  anat: 'arm leg lungs gut skull brain bone cell embryo dna chat',
  physio: 'cell blood neuron heart lungs stomach kidney gland uterus brain eye people chat',
  biochem: 'cell molecule apple battery sugar molecule kidney dna dna apple gland tubes globe',
  patho: 'microscope cell drop cocci skin vessel antibody tumour dna flame bacterium blood blood vessel bloodbag tubes vessel heart lungs stomach liver kidney sperm uterus ribbon gland tumour bone skin brain chat',
  micro: `microscope microscope bacterium petri petri flame dna shield capsule tubes shield bin antibody shield antibody antibody antibody molecule antibody antibody shield shield kidney syringe
    cocci cocci cocci cocci bacterium bacterium bacterium bacterium bacterium bacterium bacterium bacterium bacterium spiral bacterium bacterium spiral spiral tick bacterium
    virus phage molecule tubes virus virus virus virus virus virus virus bullet mosquito mosquito virus tumour
    fungus petri skin skin fungus fungus fungus fungus fungus fungus worm tubes amoeba amoeba amoeba amoeba mosquito mosquito amoeba worm worm worm worm kidney
    blood thermometer gut lungs brain kidney virus skin eye embryo shield globe people chat`,
  pharma: 'capsule neuron muscle molecule lungs gland brain heart kidney blood stomach capsule tumour antibody bottle tablet chat',
  ophthal: 'eye eye lens glasses eye eye eye eye lens eye eye eye neuron glasses eye drop skull eye drop laser vessel people chat glasses eye lens laser book',
  ent: 'ear ear ear ear ear ear ear brain ear neuron tumour ear skull skull drop flower drop skull skull tumour tooth gland larynx larynx larynx larynx larynx lungs larynx larynx larynx tumour larynx gland stomach laser microscope people chat',
  fmt: 'scales scales chat fingerprint book heart bone bullet skull flame lungs apple sperm uterus embryo scales brain magnifier bottle bottle bottle bottle seed snake seed bottle seed seed seed lungs bottle syringe',
  psm: 'people shield bars magnifier virus mosquito shield heart shield bars people pill embryo book apple syringe leaf drop gear chat gear house house scales globe bars book flame people brain people dna bin mosquito leaf chat',
};
const LISTS = Object.fromEntries(Object.entries(LIST).map(([k, v]) => [k, v.split(/\s+/)]));
export const modelFor = c => LISTS[c.subject.id][c.subject.chapters.indexOf(c)];
export const MODELS = [...new Set([...Object.values(SUBJECT_MODEL), ...Object.values(LISTS).flat()])];
