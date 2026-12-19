export function createSeed() {
  const pods = ['North Operations','Commerce East','Retention Desk','Fulfilment Care','Flex Support'].map((name,i)=>({id:'pod'+i,name,leadId:'e'+i}));
  const names = ['Ananya Rao','Rohan Mehta','Meera Shah','Arjun Nair','Ishita Kapoor','Kabir Sethi','Priya Menon','Dev Patel','Nisha Joshi','Aditya Rao','Tara Desai','Rahul Sen','Diya Khanna','Vikram Das','Aditi Verma','Neel Bhat','Sneha Iyer','Karan Malhotra','Riya Bose','Aman Gupta','Pooja Reddy','Sahil Jain','Neha Pillai','Ira Sood','Varun Shah','Simran Gill','Akash Roy','Anika Paul','Dhruv Modi','Maya Sinha','Om Prakash','Zoya Ali','Ishan Kapoor','Avni Mehta','Rahul Nanda'];
  const employees = names.map((name,i)=>({id:'e'+i,name,podId:'pod'+(i<5?i:i>=31?4:(i-5)%4),role:i<5?'Lead':i>=31?'Floater':'Agent',capacity:3,offDay:(i*3+1)%7}));
  const brandNames = ['Aurora Organics','Bloom & Root','Velvet Lane','Natura House','Cedar Living','Solstice Skin','Moss & Milk','Olive Theory','Ember Goods','Blue Fern','Luna Botanics','North Coast','Amber Ritual','Wildgrain','Daylight Co.','Sage Market','Urban Loom','Pure Harbor','Oak & Ivy','Stone Studio'];
  const brands = brandNames.map((name,i)=>({id:'b'+i,name,podId:'pod'+(i%4)}));
  const processes = [];
  const assignments = [];
  let k=0;
  const add=(brandIndex,type,ownerIds,calendar,min=1,overrides={})=>{
    const id='p'+k++;
    processes.push({id,brandId:'b'+brandIndex,type,calendar,min,overrides});
    for(const e of ownerIds) assignments.push({employeeId:'e'+e,processId:id,kind:'primary'});
    for(const e of [31,32,33,34]) assignments.push({employeeId:'e'+e,processId:id,kind:'backup'});
  };
  for(let i=0;i<16;i++) {
    const owner=i+5;
    add(i,'Customer Support',[owner],['ALL_365','DAILY_EXCL_PH','EXCL_SUN_PH'][i%3]);
    if(i<4) add(i,'NDR',[owner],['DAILY_EXCL_PH','ALL_365'][i%2]);
  }
  add(16,'Customer Support',[21], 'ALL_365');
  add(16,'ACC',[22], 'DAILY_EXCL_PH');
  add(16,'NDR',[23], 'EXCL_SUN_PH');
  add(17,'Customer Support',[24], 'ALL_365');
  add(17,'ACC',[25], 'DAILY_EXCL_PH');
  add(17,'NDR',[26], 'EXCL_SUN_PH');
  add(18,'Customer Support',[27,28], 'ALL_365');
  add(18,'ACC',[27,28], 'DAILY_EXCL_PH',1,{'6':2});
  add(19,'Customer Support',[29,30], 'ALL_365');
  add(19,'Retention',[29,30], 'EXCL_SUN_PH');
  // Leads can also cover selected processes.
  for(let i=0;i<4;i++) assignments.push({employeeId:'e'+i,processId:'p'+(i*2),kind:'backup'});
  return {pods,employees,brands,processes,assignments,
    holidays:[{date:'2027-01-26',name:'Republic Day'},{date:'2027-01-14',name:'Company holiday'}],
    absences:[{employeeId:'e8',date:'2027-01-08',type:'L'},{employeeId:'e12',date:'2027-01-19',type:'CO'}]};
}
