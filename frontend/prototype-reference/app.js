const $=s=>document.querySelector(s);
const escapes={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
const e=v=>String(v??'').replace(/[&<>"']/g,x=>escapes[x]);
const iconPaths={logo:'<path d="M5 18V7l7-4 7 4v11l-7 4z"/><path d="m5 7 7 4 7-4M12 11v11M8.5 5l7 4"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',list:'<path d="M9 6h12M9 12h12M9 18h12"/><path d="M3 6h1M3 12h1M3 18h1"/>',home:'<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/>',project:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',tasks:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="m7 12 3 3 7-7"/>',assignment:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v4H9zM9 11h6M9 15h6"/>',review:'<path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10zM13 3v7h7"/><path d="m8 14 3 3 5-5"/>',users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-4M15 3a4 4 0 0 1 0 8"/><circle cx="9" cy="7" r="4"/>',chat:'<path d="M21 11a8 8 0 0 1-8 8H8l-5 3 1.5-5A8 8 0 0 1 3 11V9a7 7 0 0 1 7-7h4a7 7 0 0 1 7 7z"/>',resource:'<path d="M4 5h6a2 2 0 0 1 2 2v14a4 4 0 0 0-4-3H4zM20 5h-6a2 2 0 0 0-2 2v14a4 4 0 0 1 4-3h4z"/>',settings:'<path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',bell:'<path d="M18 8a6 6 0 0 0-12 0c0 8-3 8-3 10h18c0-2-3-2-3-10m-8 13h4"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',plus:'<path d="M12 5v14M5 12h14"/>',chevron:'<path d="m9 18 6-6-6-6"/>',down:'<path d="m6 9 6 6 6-6"/>',back:'<path d="m14 18-6-6 6-6"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',check:'<path d="m5 12 4 4L19 6"/>',alert:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 4h.01"/>',board:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/>',menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4"/>',file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h6"/>',link:'<path d="M10 13a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-2 2M14 11a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l2-2"/>',send:'<path d="m22 2-7 20-4-9-9-4zM22 2 11 13"/>',history:'<path d="M3 12a9 9 0 1 1 3 7M3 5v7h7M12 7v5l3 2"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3m0 4h.01"/>',join:'<path d="M15 3h5v18h-5M3 12h13m-5-5 5 5-5 5"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',edit:'<path d="m14 5 5 5M4 20l5-1L21 7l-5-5L4 14z"/>'};
const i=(name,sm=false)=>'<svg class="icon'+(sm?' sm':'')+'" viewBox="0 0 24 24" aria-hidden="true">'+(iconPaths[name]||iconPaths.file)+'</svg>';
const dateBase=new Date();dateBase.setHours(0,0,0,0);
const day=n=>{let d=new Date(dateBase);d.setDate(d.getDate()+n);return d.toISOString()};
const fmt=d=>d?new Intl.DateTimeFormat('en',{month:'short',day:'numeric',year:'numeric'}).format(new Date(d)):'No deadline';
const shortDate=d=>d?new Intl.DateTimeFormat('en',{month:'short',day:'numeric'}).format(new Date(d)):'No deadline';
const dayDiff=d=>d?Math.round((new Date(d)-dateBase)/86400000):Infinity;
const dueText=d=>{let n=dayDiff(d);return !d?'No deadline':n<0?Math.abs(n)+'d overdue':n===0?'Due today':n===1?'Due tomorrow':'Due '+shortDate(d)};
const dueStyle=d=>dayDiff(d)<0?'red':dayDiff(d)<=3?'amber':'';
const seedWS=[{id:'w1',name:'Web Technology',code:'WT',desc:'Year 3 · Semester 1',owner:'Ms. Sopheak',members:24,tile:'#e8e3fa',ink:'#6355bd',projects:3},{id:'w2',name:'Database Systems',code:'DB',desc:'Year 3 · Semester 1',owner:'Mr. Vannak',members:21,tile:'#dcefe8',ink:'#367d65',projects:2},{id:'w3',name:'Software Engineering',code:'SE',desc:'Year 3 · Group projects',owner:'Ms. Sopheak',members:18,tile:'#eae2f8',ink:'#7753ad',projects:2},{id:'w4',name:'Research Methods',code:'RM',desc:'Year 3 · Semester 1',owner:'Mr. Sokha',members:26,tile:'#f8ead8',ink:'#a86b31',projects:1}];
const seedP=[{id:'p1',ws:'w1',name:'Campus portal',desc:'Design and build a student-facing campus portal.',code:'CP',tile:'#e8e3fa',ink:'#6355bd',status:'In Progress',progress:60,members:4},{id:'p2',ws:'w1',name:'Library management',desc:'Create a simple library management web application.',code:'LM',tile:'#dcefe8',ink:'#367d65',status:'In Progress',progress:40,members:5},{id:'p3',ws:'w1',name:'Personal portfolio',desc:'Build an accessible responsive personal website.',code:'PP',tile:'#eae2f8',ink:'#7753ad',status:'Completed',progress:100,members:3},{id:'p4',ws:'w2',name:'Library database',desc:'Normalize a relational database for a library.',code:'LD',tile:'#dcefe8',ink:'#367d65',status:'In Progress',progress:50,members:4},{id:'p5',ws:'w2',name:'Student records',desc:'Model a student information system.',code:'SR',tile:'#e8e3fa',ink:'#6355bd',status:'Pending',progress:0,members:5},{id:'p6',ws:'w3',name:'Sprint planning',desc:'Collaborate on the initial sprint.',code:'SP',tile:'#eae2f8',ink:'#7753ad',status:'In Progress',progress:33,members:4},{id:'p7',ws:'w3',name:'Requirements analysis',desc:'Document functional requirements.',code:'RA',tile:'#f8ead8',ink:'#a86b31',status:'Pending',progress:0,members:4},{id:'p8',ws:'w4',name:'Research proposal',desc:'Develop a clear research question and approach.',code:'RP',tile:'#f8ead8',ink:'#a86b31',status:'In Progress',progress:50,members:3}];
const seedT=[{id:'t1',p:'p1',title:'Build the login page',due:day(1),status:'In Progress',priority:'High',desc:'Create a responsive login page for the campus portal. Include email and password fields, client-side validation, and clear error states.',requirements:['Responsive layout for mobile and desktop','Accessible form labels and validation','Submit your source code or a repository link']},{id:'t2',p:'p1',title:'Design dashboard wireframes',due:day(-2),status:'In Progress',priority:'Medium',desc:'Prepare clear wireframes for the student dashboard. Show the main navigation, upcoming assignments, and project progress.',requirements:['Desktop and mobile wireframes','Short explanation of your design decisions']},{id:'t3',p:'p1',title:'Create database schema',due:day(3),status:'Pending',priority:'Medium',desc:'Design the core entities and relationships for the campus portal.',requirements:['ER diagram','List tables and primary keys']},{id:'t4',p:'p2',title:'API documentation',due:day(2),status:'In Progress',priority:'Medium',desc:'Document the library API endpoints with requests, responses and examples.',requirements:['Document all CRUD endpoints']},{id:'t5',p:'p2',title:'Library search interface',due:day(7),status:'Pending',priority:'Low',desc:'Create a search page for books, with category filters.',requirements:['Include an empty result state']},{id:'t6',p:'p3',title:'Responsive landing page',due:day(-8),status:'Completed',priority:'Medium',desc:'Create a responsive landing page with a clear content hierarchy.',requirements:['Submit final website link']},{id:'t7',p:'p1',title:'Set up project repository',due:day(-10),status:'Completed',priority:'Low',desc:'Initialize the repository and add a README.',requirements:['Repository link and README']},{id:'t8',p:'p2',title:'Test book checkout flow',due:day(6),status:'Pending',priority:'High',desc:'Test the book checkout flow and note edge cases.',requirements:['Test checklist']},{id:'t9',p:'p4',title:'Entity relationship diagram',due:day(3),status:'In Progress',priority:'Medium',desc:'Prepare the ER diagram.',requirements:[]},{id:'t10',p:'p5',title:'Normalize student records',due:day(-1),status:'Pending',priority:'High',desc:'Normalize the tables to 3NF.',requirements:[]},{id:'t11',p:'p6',title:'Sprint backlog',due:day(5),status:'Pending',priority:'Medium',desc:'Prepare the first sprint backlog.',requirements:[]},{id:'t12',p:'p8',title:'Draft research question',due:day(4),status:'In Progress',priority:'Medium',desc:'Submit a draft research question and motivation.',requirements:[]}];
const seedS=[{id:'s1',t:'t4',who:'Dara Sok',attempt:1,status:'Submitted',at:day(-1),notes:'Completed the endpoint documentation and added example requests.',files:['api-documentation.pdf'],links:[]},{id:'s2',t:'t2',who:'Dara Sok',attempt:1,status:'Revision Required',at:day(-4),notes:'First set of dashboard wireframes.',files:['dashboard-wireframes.pdf'],links:[],feedback:'Good start! Please add a mobile layout and make the upcoming assignments section easier to find.',reviewer:'Ms. Sopheak'},{id:'s3',t:'t6',who:'Dara Sok',attempt:1,status:'Approved',at:day(-7),notes:'The page is responsive on mobile, tablet and desktop.',files:['portfolio.zip'],links:[],feedback:'Great work. The visual hierarchy is clear and the mobile layout works well.',reviewer:'Ms. Sopheak'},{id:'s4',t:'t7',who:'Dara Sok',attempt:1,status:'Approved',at:day(-9),notes:'Repository and README are ready.',files:['README.md'],links:[],feedback:'Approved.',reviewer:'Ms. Sopheak'},{id:'s5',t:'t1',who:'Sreyneang Lim',attempt:1,status:'Submitted',at:day(0),notes:'The login form and validation are implemented.',files:['login-page.zip'],links:[]},{id:'s6',t:'t3',who:'Vicheka Chan',attempt:1,status:'Submitted',at:day(-1),notes:'ER diagram attached for review.',files:['schema.pdf'],links:[]}];
let workspaces=structuredClone(seedWS),projects=structuredClone(seedP),tasks=structuredClone(seedT),submissions=structuredClone(seedS);
const demoKey='sthapna-combined-v2';try{const saved=JSON.parse(localStorage.getItem(demoKey));if(saved&&['workspaces','projects','tasks','submissions'].every(k=>Array.isArray(saved[k]))){({workspaces,projects,tasks,submissions}=saved)}}catch{}
function saveDemo(){try{localStorage.setItem(demoKey,JSON.stringify({workspaces,projects,tasks,submissions}))}catch{}}
let state={pendingModule:null,contextPicker:false,contextAnchor:null,resourceFilter:'all',role:'student',ws:null,page:'workspaces',query:'',workspaceView:'grid',workspaceTab:'All workspaces',taskView:'board',projectFilter:'all',priority:'all',taskStatus:'all',sort:'default',deadline:'all',assignmentTab:'Upcoming',reviewTab:'Awaiting review',detail:null,history:false,form:false,reviewDecision:'',notificationTab:'All',notificationWorkspace:'all',modal:null,menu:false};

let authMode='login',authRole='student',authEmail='',authMessage='';
const logo=()=>'<span class="cube-logo" aria-hidden="true"><span></span><span></span><span></span></span><span class="brand-word">sthapna<span>.</span></span>';
function authView(){
 const reg=authMode==='register',forgot=authMode==='forgot',reset=authMode==='reset',demo=authMode==='demo';
 const title=reg?'Create your account':forgot?'Forgot your password?':reset?'Reset your password':demo?'Explore Sthapna':'Welcome back';
 const desc=reg?'Join your academic workspace.':forgot?'Enter your email to preview account recovery.':reset?'Choose a new password for the demo.':demo?'Choose a role to explore the prototype.':'Sign in to your Sthapna account.';
 const roleChoice='<div class="auth-role" aria-label="Choose role">'+['student','teacher'].map(r=>'<button type="button" data-act="authRole:'+r+'" aria-pressed="'+(authRole===r)+'" class="'+(authRole===r?'selected':'')+'">'+i(r==='student'?'resource':'users')+'<span>'+r[0].toUpperCase()+r.slice(1)+'</span></button>').join('')+'</div>';
 const password='<div class="auth-field"><label for="auth-password">'+(reset?'New password':'Password')+'</label><div class="auth-password"><input required minlength="6" id="auth-password" type="password" placeholder="Enter your password" autocomplete="off"><button type="button" data-act="togglePassword" aria-label="Show password"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg></button></div></div>';
 return '<main class="auth-layout"><section class="auth-left"><header class="auth-brand">'+logo()+'</header><div class="auth-content"><h1>'+title+'</h1><p class="auth-desc">'+desc+'</p>'+(demo?'<div class="demo-roles"><button class="demo-choice" data-act="enter:student"><span class="demo-role-icon">'+i('resource')+'</span><span><strong>Student demo</strong><small>View assignments, submit work, track progress</small></span>'+i('chevron')+'</button><button class="demo-choice" data-act="enter:teacher"><span class="demo-role-icon">'+i('users')+'</span><span><strong>Teacher demo</strong><small>Create projects, manage tasks, review work</small></span>'+i('chevron')+'</button></div><button class="auth-link auth-back" data-act="auth:login">Back to sign in</button>':'<form id="auth-form">'+(reg?'<div class="auth-field"><label for="auth-name">Full name</label><input id="auth-name" required placeholder="Your full name" autocomplete="off"></div><div class="auth-field"><label>I am a</label>'+roleChoice+'</div>':'')+(!reset?'<div class="auth-field"><label for="auth-email">Email address</label><input id="auth-email" type="email" required placeholder="name@example.com" value="'+e(authEmail)+'" autocomplete="off"></div>':'')+(!forgot?password:'')+(!reg&&!forgot&&!reset?'<div class="auth-forgot"><button type="button" class="auth-link" data-act="auth:forgot">Forgot password?</button></div>':'')+(authMessage?'<p class="auth-message" role="status">'+e(authMessage)+'</p>':'')+'<button class="auth-primary" type="submit">'+(reg?'Create account':forgot?'Send reset link':reset?'Reset password':'Sign in')+'</button></form><p class="auth-switch">'+(reg?'Already have an account? <button class="auth-link" data-act="auth:login">Sign in</button>':forgot||reset?'<button class="auth-link" data-act="auth:login">Back to sign in</button>':'New to Sthapna? <button class="auth-link" data-act="auth:register">Create an account</button>')+'</p>'+(!reg&&!forgot&&!reset?'<button class="auth-link auth-explore" data-act="auth:demo">Explore demo</button>':''))+'</div><footer class="auth-footer">UI prototype · Use sample credentials only</footer></section><aside class="auth-visual"><div class="auth-art"><img src="hero.png" alt="Lavender academic illustration of books, a checklist, pens and a plant"></div><div class="auth-caption"><h2>Learn together. <span>Build together.</span></h2><p>Your classes, projects and assignments in one place.</p></div></aside></main>';
}
function enterDemo(role){authMode=null;authMessage='';authEmail='';state.role=role;state.ws=null;state.workspaceTab='All workspaces';state.notificationTab='All';state.notificationWorkspace='all';state.calendarWorkspace='all';state.calendarStatus='all';navigate('workspaces')}
function openAuth(mode){const email=$('#auth-email');if(email)authEmail=email.value;authMode=mode;authMessage='';render()}

const project=id=>projects.find(x=>x.id===id),task=id=>tasks.find(x=>x.id===id),ws=()=>workspaces.find(x=>x.id===state.ws);
const wt=()=>tasks.filter(t=>project(t.p)?.ws===state.ws),wp=()=>projects.filter(p=>p.ws===state.ws),mine=t=>taskPeople(t.id).some(m=>m.id==='dara');
const visibleTasks=()=>wt().filter(t=>isManager()||mine(t));
const ownSub=t=>submissions.filter(s=>s.t===t.id&&s.who==='Dara Sok').sort((a,b)=>b.attempt-a.attempt);
const latest=t=>ownSub(t)[0];
const category=t=>{let s=latest(t);return s?.status==='Approved'?'Completed':s?.status==='Submitted'?'Pending review':dayDiff(t.due)<0?'Past due':'Upcoming'};
const reviewGroup=s=>s.status==='Submitted'?'Awaiting review':s.status==='Revision Required'?'Revision required':'Approved';
const reviewList=()=>submissions.filter(s=>project(task(s.t)?.p)?.ws===state.ws).sort((a,b)=>new Date(b.at)-new Date(a.at));
const initials=n=>n.split(' ').filter(x=>x).slice(0,2).map(x=>x[0]).join('').toUpperCase();
const pill=(s,style)=>'<span class="pill '+(style||({'Pending':'','In Progress':'blue','Completed':'green','Submitted':'blue','Approved':'green','Revision Required':'amber','High':'red','Medium':'amber','Low':''}[s]||''))+'">'+e(s)+'</span>';
const btn=(label,act,kind='outline',ic='',extra='')=>'<button type="button" class="btn '+kind+'" data-act="'+e(act)+'" '+extra+'>'+(ic?i(ic,true):'')+e(label)+'</button>';
const mini=(a)=>'<span class="mini-tile" style="--tile:'+a.tile+';--ink:'+a.ink+'">'+e(a.code)+'</span>';
const avatar=(name,cl='')=>'<span class="avatar '+cl+'">'+e(initials(name))+'</span>';
const nav=(label,ic,page,badge='')=>'<button class="nav '+(state.page===page||(page==='assignments'&&['assignment','submit'].includes(state.page))||(page==='reviews'&&state.page==='review')?'active':'')+'" data-act="nav:'+page+'">'+i(ic)+e(label)+(badge?'<span class="count">'+badge+'</span>':'')+'</button>';
const field=(name,options,chosen,label)=>'<select class="field '+(['projectFilter','deadline','memberRole','calendarWorkspace','calendarStatus','notificationWorkspace'].includes(name)?'context-inline':'')+'" data-field="'+name+'" aria-label="'+e(label)+'">'+options.map(([v,l])=>'<option value="'+e(v)+'" '+(v===chosen?'selected':'')+'>'+e(l)+'</option>').join('')+'</select>';
const search=placeholder=>'<label class="search">'+i('search',true)+'<input data-field="query" aria-label="'+e(placeholder)+'" placeholder="'+e(placeholder)+'" value="'+e(state.query)+'"></label>';
const tabs=(key,items,selected)=>'<div class="tabs '+(['assignmentTab','reviewTab','memberTab','notificationTab'].includes(key)?'context-inline':'')+'" role="tablist">'+items.map(x=>{let [v,c]=Array.isArray(x)?x:[x,null];return '<button role="tab" aria-selected="'+(v===selected)+'" class="tab '+(v===selected?'on':'')+'" data-act="tab:'+key+':'+e(v)+'">'+e(v)+(c!==null?'<span class="tabcount">'+c+'</span>':'')+'</button>'}).join('')+'</div>';
const seg=(key,items,selected)=>'<div class="seg">'+items.map(([v,label,ic])=>'<button aria-label="'+e(label)+'" aria-pressed="'+(v===selected)+'" class="'+(v===selected?'on':'')+'" data-act="view:'+key+':'+v+'">'+i(ic,true)+(key==='taskView'?e(label):'')+'</button>').join('')+'</div>';
const empty=(title,desc,ic='assignment')=>'<div class="empty"><span class="item-icon">'+i(ic)+'</span><h3>'+e(title)+'</h3>'+(desc?'<p>'+e(desc)+'</p>':'')+'</div>';
const head=(_title,actions='')=>actions?'<div class="page-tools actions">'+actions+'</div>':'';
const stat=(label,val,ic,sty,sub,action)=>'<button class="panel stat click" data-act="'+action+'" aria-label="'+e(label+' '+val+'. '+sub)+'"><span class="stat-icon '+sty+'">'+i(ic)+'</span><span class="stat-copy"><strong class="stat-num">'+val+'</strong><span class="stat-label">'+e(label)+'</span></span></button>';
// Global, role-specific notification inbox. Read state is local to the preview.
const notificationReadState=new Map();
const isNotificationRead=n=>notificationReadState.has(n.id)?notificationReadState.get(n.id):n.read;
function notificationList(){
  const teacher=state.role==='teacher',list=[];
  const owns=w=>w?.owner==='Ms. Sopheak';
  for(const s of submissions){
    let t=task(s.t),p=project(t?.p),w=workspaces.find(x=>x.id===p?.ws);
    if(!t||!w)continue;
    if(teacher&&owns(w)){
      list.push({id:'teacher-sub-'+s.id,ws:w.id,icon:'review',tone:'blue',title:'New submission',message:s.who+' submitted “'+t.title+'”.',at:s.at,read:s.status!=='Submitted',target:'review',targetId:s.id});
    }else if(!teacher&&mine(t)&&s.who==='Dara Sok'&&s.status!=='Submitted'){
      let revision=s.status==='Revision Required';
      list.push({id:'student-review-'+s.id,ws:w.id,icon:revision?'alert':'check',tone:revision?'amber':'green',title:revision?'Revision requested':'Submission approved',message:(s.reviewer||w.owner)+(revision?' requested changes to “':' approved “')+t.title+'”.',at:s.reviewedAt||new Date(new Date(s.at).getTime()+86400000).toISOString(),read:!revision&&s.id==='s4',target:'assignment',targetId:t.id});
    }
  }
  for(const t of tasks){
    let p=project(t.p),w=workspaces.find(x=>x.id===p?.ws);
    if(!w||!t.due)continue;
    let diff=dayDiff(t.due);
    if(teacher){
      if(owns(w)&&t.status!=='Completed'&&diff<0)list.push({id:'teacher-late-'+t.id,ws:w.id,icon:'clock',tone:'amber',title:'Overdue task',message:'“'+t.title+'” was due '+shortDate(t.due)+'.',at:day(0),read:false,target:'task',targetId:t.id});
    }else if(mine(t)&&!['Completed','Pending review'].includes(category(t))&&diff<=1){
      list.push({id:'student-due-'+t.id,ws:w.id,icon:'calendar',tone:diff<0?'amber':'blue',title:diff<0?'Assignment overdue':diff===0?'Assignment due today':'Assignment due tomorrow',message:'“'+t.title+'” '+(diff<0?'is '+Math.abs(diff)+' day'+(diff===-1?'':'s')+' overdue.':'is due '+shortDate(t.due)+'.'),at:day(0),read:false,target:'assignment',targetId:t.id});
    }
  }
  if(!teacher){let t=task('t3'),p=project(t?.p);if(t&&p&&mine(t))list.push({id:'student-assigned-t3',ws:p.ws,icon:'assignment',tone:'blue',title:'New assignment',message:'You were assigned “'+t.title+'”.',at:day(-2),read:true,target:'assignment',targetId:t.id});}
  return list.concat(announcementNotifications()).sort((a,b)=>new Date(b.at)-new Date(a.at));
}
const unreadNotifications=()=>notificationList().filter(n=>!isNotificationRead(n));
function notificationRow(n){
  let w=workspaces.find(x=>x.id===n.ws),read=isNotificationRead(n);
  return '<div class="notification-row '+(read?'':'unread')+'"><button class="notification-link" data-act="notificationOpen:'+e(n.id)+'"><span class="item-icon '+e(n.tone)+'">'+i(n.icon)+'</span><span class="notification-copy"><span class="notification-title">'+e(n.title)+(!read?'<span class="unread-indicator" aria-label="Unread"></span>':'')+'</span><span class="notification-message">'+e(n.message)+'</span><span class="notification-meta">'+e(w?.name)+'<span aria-hidden="true"> · </span>'+e(shortDate(n.at))+'</span></span>'+i('chevron',true)+'</button><button class="iconbtn notification-mark" data-act="notificationToggle:'+e(n.id)+'" aria-label="'+(read?'Mark as unread':'Mark as read')+'" title="'+(read?'Mark as unread':'Mark as read')+'">'+i(read?'bell':'check',true)+'</button></div>';
}
function notificationsPage(){
  let list=notificationList(),unread=list.filter(n=>!isNotificationRead(n)).length;
  let options=[['all','All workspaces'],...allowedWorkspaces().map(w=>[w.id,w.name])];
  let filtered=list.filter(n=>(state.notificationTab!=='Unread'||!isNotificationRead(n))&&(state.notificationWorkspace==='all'||n.ws===state.notificationWorkspace));
  let isToday=n=>new Date(n.at).toDateString()===dateBase.toDateString();
  let today=filtered.filter(isToday),earlier=filtered.filter(n=>!isToday(n));
  let group=(title,items)=>items.length?'<div class="notification-group"><h2>'+title+'</h2><div class="panel notification-panel">'+items.map(notificationRow).join('')+'</div></div>':'';
  return '<div class="notification-toolbar context-inline">'+tabs('notificationTab',[['All',list.length],['Unread',unread]],state.notificationTab)+field('notificationWorkspace',options,state.notificationWorkspace,'Filter by workspace')+'</div>'+
    (filtered.length?group('Today',today)+group('Earlier',earlier):'<div class="panel">'+empty(state.notificationTab==='Unread'?'You’re all caught up':'No notifications','','bell')+'</div>');
}

// Calendar dates are represented as local YYYY-MM-DD strings, not UTC day boundaries.
const localDateKey=d=>{let x=d instanceof Date?d:new Date(d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
const fromDateKey=k=>new Date(k+'T00:00:00');
const todayKey=localDateKey(dateBase);
const addDays=(k,n)=>{let d=fromDateKey(k);d.setDate(d.getDate()+n);return localDateKey(d)};
const monthStart=k=>k.slice(0,7)+'-01';
const monthShift=(k,n)=>{let d=fromDateKey(monthStart(k));d.setMonth(d.getMonth()+n);return localDateKey(d)};
const monday=k=>addDays(k,-((fromDateKey(k).getDay()+6)%7));
const monthLabel=k=>fromDateKey(k).toLocaleDateString('en',{month:'long',year:'numeric'});
const fullDay=k=>fromDateKey(k).toLocaleDateString('en',{weekday:'long',month:'long',day:'numeric'});
const weekdays=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const calendarDays=(k,week=false)=>{let first=week?monday(k):monday(monthStart(k)),last=week?addDays(first,6):addDays(monday(addDays(monthShift(k,1),-1)),6),out=[];for(let d=first;d<=last;d=addDays(d,1))out.push(d);return out};
Object.assign(state,{calendarDate:todayKey,calendarFocus:todayKey,calendarView:'month',calendarWorkspace:'all',calendarStatus:'all',calendarBack:false});
function calendarTasks(){
  return tasks.filter(t=>{
    const w=workspaces.find(w=>w.id===project(t.p)?.ws);
    if(!w||!t.due||(!mine(t)&&!(state.role==='teacher'&&w.owner==='Ms. Sopheak')))return false;
    if(state.calendarWorkspace!=='all'&&w.id!==state.calendarWorkspace)return false;
    const status=calendarTaskStatus(t);
    return state.calendarStatus==='all'||state.calendarStatus===status;
  }).sort((a,b)=>new Date(a.due)-new Date(b.due)||a.title.localeCompare(b.title));
}
function calendarTaskStatus(t){
  const w=workspaces.find(w=>w.id===project(t.p)?.ws),manager=state.role==='teacher'&&w?.owner==='Ms. Sopheak';
  if(!manager){const c=category(t);if(c==='Completed')return 'completed';if(c==='Pending review')return 'review';}
  else if(t.status==='Completed')return 'completed';
  else if(submissions.some(s=>s.t===t.id&&s.status==='Submitted'))return 'review';
  return dayDiff(t.due)<0?'overdue':'upcoming';
}
const calendarStatusLabels={upcoming:'Upcoming',overdue:'Past due',review:'Pending review',completed:'Completed'};
function calendarEvent(t,compact=false){
  const p=project(t.p),w=workspaces.find(w=>w.id===p.ws),status=calendarTaskStatus(t);
  return compact?'<button class="cal-event '+status+'" data-act="calendarTask:'+t.id+'" title="'+e(t.title+' · '+w.name)+'"><span class="event-mark"></span><span>'+e(t.title)+'</span></button>':
  '<button class="cal-agenda-row" data-act="calendarTask:'+t.id+'"><span class="cal-agenda-icon '+status+'">'+i('assignment',true)+'</span><span class="cal-agenda-copy"><strong>'+e(t.title)+'</strong><small>'+e(p.name+' · '+w.name)+'</small></span><span class="cal-agenda-status '+status+'">'+e(calendarStatusLabels[status])+'</span>'+i('chevron',true)+'</button>';
}
function calendarLegend(){return '<div class="cal-legend">'+Object.entries(calendarStatusLabels).map(([v,l])=>'<span><b class="event-mark '+v+'"></b>'+l+'</span>').join('')+'</div>'}
function calendarPage(){
  const list=calendarTasks(),byDate=new Map();for(const t of list){let k=localDateKey(t.due);if(!byDate.has(k))byDate.set(k,[]);byDate.get(k).push(t)}
  const k=state.calendarDate,selected=state.calendarFocus,view=state.calendarView,days=calendarDays(k,view==='week'),selectedTasks=byDate.get(selected)||[];
  const visibleDays=view==='agenda'?Array.from({length:30},(_,n)=>addDays(k,n)):days;
  const heading=view==='week'?shortDate(fromDateKey(days[0]))+' – '+shortDate(fromDateKey(days.at(-1)))+', '+fromDateKey(days.at(-1)).getFullYear():view==='agenda'?shortDate(fromDateKey(k))+' – '+fmt(fromDateKey(addDays(k,29))):monthLabel(k);
  const navBar='<div class="cal-toolbar"><div class="cal-navigation">'+btn('Today','calendarToday','outline')+'<button class="iconbtn cal-arrow" aria-label="Previous '+(view==='month'?'month':view==='week'?'week':'30 days')+'" data-act="calendarMove:-1">'+i('back')+'</button><button class="iconbtn cal-arrow" aria-label="Next '+(view==='month'?'month':view==='week'?'week':'30 days')+'" data-act="calendarMove:1">'+i('chevron')+'</button><h2>'+e(heading)+'</h2></div><div class="cal-switch context-inline" aria-label="Calendar view">'+['month','week','agenda'].map(v=>'<button aria-pressed="'+(view===v)+'" class="'+(view===v?'on':'')+'" data-act="calendarView:'+v+'">'+v[0].toUpperCase()+v.slice(1)+'</button>').join('')+'</div></div>';
  let body;
  if(view==='agenda'){
    let items=visibleDays.filter(d=>byDate.has(d));
    body='<div class="cal-agenda-list">'+(items.length?items.map(d=>'<section class="cal-agenda-group"><h3>'+e(fullDay(d))+(d===todayKey?' <span class="pill blue">Today</span>':'')+'</h3>'+byDate.get(d).map(t=>calendarEvent(t)).join('')+'</section>').join(''):empty('No deadlines in this period','Try another date range or filter.','calendar'))+'</div>';
  }else{
    body='<div class="cal-weekdays">'+weekdays.map(d=>'<span>'+d+'</span>').join('')+'</div><div class="cal-grid '+(view==='week'?'weekly':'')+'">'+days.map(d=>{
      let events=byDate.get(d)||[],outside=view==='month'&&d.slice(0,7)!==k.slice(0,7);
      return '<div class="cal-day '+(outside?'outside ':'')+(d===selected?'selected ':'')+(d===todayKey?'today':'')+'" data-area-act="calendarDay:'+d+'"><button class="cal-day-number" data-act="calendarDay:'+d+'" aria-pressed="'+(d===selected)+'" aria-label="'+e(fullDay(d)+', '+events.length+' deadline'+(events.length===1?'':'s'))+'">'+fromDateKey(d).getDate()+'</button><div class="cal-events">'+events.slice(0,view==='week'?8:3).map(t=>calendarEvent(t,true)).join('')+(events.length>(view==='week'?8:3)?'<button class="cal-more" data-act="calendarDay:'+d+'">+'+(events.length-(view==='week'?8:3))+' more</button>':'')+'</div><button class="cal-mobile-events" data-act="calendarDay:'+d+'" aria-label="'+e(events.length+' deadlines on '+fullDay(d))+'" '+(!events.length?'hidden':'')+'>'+events.slice(0,3).map(t=>'<span class="event-mark '+calendarTaskStatus(t)+'"></span>').join('')+(events.length>3?'<small>+'+(events.length-3)+'</small>':'')+'</button></div>';
    }).join('')+'</div>';
  }
  const upcoming=list.filter(t=>localDateKey(t.due)>=todayKey&&calendarTaskStatus(t)!=='completed').slice(0,4);
  const side='<aside class="cal-side"><div class="panel cal-day-panel"><div class="panel-head"><div><h2>'+e(fullDay(selected))+'</h2></div><span class="pill">'+selectedTasks.length+'</span></div>'+(selectedTasks.length?selectedTasks.map(t=>calendarEvent(t)).join(''):'<p class="cal-day-empty muted small">No deadlines.</p>')+'</div><div class="panel cal-day-panel"><div class="panel-head"><h2>Coming up</h2></div>'+(upcoming.length?upcoming.map(t=>'<div class="cal-upcoming-date">'+e(shortDate(t.due))+'</div>'+calendarEvent(t)).join(''):'<p class="cal-day-empty muted small">No upcoming deadlines.</p>')+'</div></aside>';
  return '<div class="cal-filters">'+field('calendarWorkspace',[['all','All workspaces'],...allowedWorkspaces().map(w=>[w.id,w.name])],state.calendarWorkspace,'Filter calendar by workspace')+field('calendarStatus',[['all','All statuses'],...Object.entries(calendarStatusLabels)],state.calendarStatus,'Filter calendar by status')+calendarLegend()+'</div><div class="calendar-layout"><section class="panel cal-panel">'+navBar+body+'</section>'+side+'</div>';
}
// Inline date popover updates only its own DOM, so opening or moving months preserves the form draft.
let dpId=null,dpMonth=todayKey,dpFocus=todayKey;
function datePicker(id,label){
  return '<div class="date-picker" id="'+id+'-picker"><input type="hidden" id="'+id+'" name="'+id+'"><button type="button" class="date-trigger" id="'+id+'-trigger" data-dp="open:'+id+'" data-date-label="'+label+'" aria-label="'+label+', choose date" aria-expanded="false" aria-controls="'+id+'-popup"><span>'+i('calendar',true)+' <span class="date-value muted">Select date</span></span>'+i('down',true)+'</button><div class="date-popup" id="'+id+'-popup" hidden></div></div>';
}
function dpMin(){return dpId==='create-date'?$('#create-start')?.value||'':''}
function hidePicker(restore=false){if(!dpId)return;let id=dpId,p=$('#'+id+'-popup'),tr=$('#'+id+'-trigger');if(p)p.hidden=true;if(tr){tr.setAttribute('aria-expanded','false');if(restore)tr.focus()}dpId=null}
function renderPicker(focus=false){
  if(!dpId)return;
  let popup=$('#'+dpId+'-popup'),trigger=$('#'+dpId+'-trigger'),input=$('#'+dpId);if(!popup||!trigger||!input){dpId=null;return}
  let d=fromDateKey(dpMonth),chosen=input.value,min=dpMin(),year=d.getFullYear();
  const months=Array.from({length:12},(_,n)=>'<option value="'+(n+1)+'" '+(n===d.getMonth()?'selected':'')+'>'+new Date(2000,n,1).toLocaleDateString('en',{month:'long'})+'</option>').join('');
  const years=Array.from({length:41},(_,n)=>year-20+n).map(y=>'<option '+(y===year?'selected':'')+'>'+y+'</option>').join('');
  popup.hidden=false;trigger.setAttribute('aria-expanded','true');
  popup.innerHTML='<div class="dp-top"><button type="button" class="iconbtn" data-dp="move:-1" aria-label="Previous month">'+i('back',true)+'</button><select class="field" data-dp-change="month" aria-label="Month">'+months+'</select><select class="field" data-dp-change="year" aria-label="Year">'+years+'</select><button type="button" class="iconbtn" data-dp="move:1" aria-label="Next month">'+i('chevron',true)+'</button></div><div class="dp-weekdays">'+weekdays.map(w=>'<span>'+w.slice(0,2)+'</span>').join('')+'</div><div class="dp-grid">'+calendarDays(dpMonth).map(k=>'<button type="button" data-dp="choose:'+k+'" class="dp-day '+(k.slice(0,7)!==dpMonth.slice(0,7)?'outside ':'')+(k===todayKey?'today ':'')+(k===chosen?'picked':'')+'" aria-label="'+e(fullDay(k)+', '+fromDateKey(k).getFullYear())+'" aria-pressed="'+(k===chosen)+'" '+(min&&k<min?'disabled':'')+' tabindex="'+(k===dpFocus?'0':'-1')+'">'+fromDateKey(k).getDate()+'</button>').join('')+'</div><div class="dp-footer"><button type="button" class="btn ghost sm" data-dp="clear">Clear</button><button type="button" class="btn ghost sm" data-dp="choose:'+todayKey+'" '+(min&&todayKey<min?'disabled':'')+'>Today</button></div>';
  if(focus)popup.querySelector('[data-dp="choose:'+dpFocus+'"]:not(:disabled)')?.focus();
}
function updateDateTrigger(id,value){
  let input=$('#'+id),tr=$('#'+id+'-trigger');if(!input||!tr)return;
  input.value=value;
  let span=tr.querySelector('.date-value');span.textContent=value?fmt(fromDateKey(value)):'Select date';span.classList.toggle('muted',!value);tr.setAttribute('aria-label',tr.dataset.dateLabel+', '+(value?fmt(fromDateKey(value)):'choose date'));
  if(id==='create-start'){let due=$('#create-date');if(value&&due?.value&&due.value<value){updateDateTrigger('create-date','');toast('Due date cleared because it was before the start date.')}}
}
function handlePicker(action){
  const [cmd,v]=action.split(':');
  if(cmd==='open'){if(dpId===v){hidePicker(true);return}hidePicker();dpId=v;dpFocus=$('#'+v)?.value||todayKey;let min=dpMin();if(min&&dpFocus<min)dpFocus=min;dpMonth=monthStart(dpFocus);renderPicker(true);return}
  if(!dpId)return;
  if(cmd==='move'){dpMonth=monthShift(dpMonth,Number(v));dpFocus=dpMonth;renderPicker();$('#'+dpId+'-popup [data-dp="move:'+v+'"]')?.focus()}
  else if(cmd==='clear'){updateDateTrigger(dpId,'');hidePicker(true)}
  else if(cmd==='choose'&&(!dpMin()||v>=dpMin())){updateDateTrigger(dpId,v);hidePicker(true)}
}

// Main modules live on the rail; each module owns its contextual navigation.
const workspaceModules=['overview','projects','tasks','assignments','reviews','members','resources','channels'];
const currentModule=()=>({assignment:'assignments',submit:'assignments',review:'reviews'}[state.page]||state.pendingModule||state.page);
const sectionNames={workspaces:'Workspaces',overview:'Dashboard',projects:'Projects',tasks:'Tasks',assignments:'Assignments',reviews:'Reviews',channels:'Channels',resources:'Resources',members:'Members',calendar:'Calendar',notifications:'Notifications',settings:'Settings'};
const allowedWorkspaces=()=>workspaces.filter(w=>state.role==='teacher'||roster(w.id).some(m=>m.id==='dara'));
const moduleForRole=target=>['assignments','reviews'].includes(target)?(isManager()?'reviews':'assignments'):target;
function globalRail(){
  const workModule=state.ws?moduleForRole('assignments'):state.role==='teacher'?'reviews':'assignments';
  const active=currentModule();
  const entries=[['Workspaces','grid','workspaces'],...(ws()?[['Dashboard','home','overview'],['Projects','project','projects'],['Tasks','tasks','tasks'],[sectionNames[workModule],workModule==='reviews'?'review':'assignment',workModule],['Channels','chat','channels'],['Resources','resource','resources'],['Members','users','members']]:[]),['Calendar','calendar','calendar'],['Notifications','bell','notifications']];
  const unread=unreadNotifications().length;
  const workCount=state.ws?(workModule==='reviews'?reviewList().filter(x=>x.status==='Submitted').length:visibleTasks().filter(t=>category(t)==='Past due').length):0;
  const link=([label,icon,target],count=0)=>'<button class="rail-link '+(active===target?'active':'')+'" data-act="rail:'+target+'" '+(active===target?'aria-current="page"':'')+'>'+i(icon)+'<span>'+e(label)+'</span>'+(count?'<span class="rail-count">'+count+'</span>':'')+'</button>';
  return '<aside class="global-rail '+(state.menu?'open':'')+'" aria-label="Main navigation"><button class="rail-brand" data-act="rail:workspaces" aria-label="Sthapna home">'+logo().split('<span class="brand-word">')[0]+'</button><nav class="rail-links">'+entries.map(x=>link(x,x[2]==='notifications'?unread:x[2]===workModule?workCount:0)).join('')+'</nav><div class="rail-footer">'+link(['Settings','settings','settings'])+'<button class="rail-link" data-act="signout">'+i('join')+'<span>Sign out</span></button></div></aside>';
}
const contextItem=(label,icon,action,active=false,count=null)=>'<button class="nav context-item '+(active?'active':'')+'" data-act="'+e(action)+'" '+(active?'aria-current="true"':'')+'>'+i(icon,true)+'<span class="context-item-label">'+e(label)+'</span>'+(count!==null?'<span class="count">'+count+'</span>':'')+'</button>';
const contextGroup=(label,items)=>(label?'<div class="nav-label">'+e(label)+'</div>':'')+items;
const contextFilter=(key,label,items,icon='list')=>contextGroup(label,items.map(([v,l,c])=>contextItem(l,icon,'context:'+key+':'+v,state[key]===v,c??null)).join(''));
const workspaceList=(action='open')=>allowedWorkspaces().map(x=>'<button class="nav workspace-nav '+(state.ws===x.id?'active':'')+'" data-act="'+action+':'+e(x.id)+'">'+mini(x)+'<span class="context-item-label">'+e(x.name)+'</span></button>').join('')||'<p class="empty-context">No workspaces yet.</p>';
const projectOptions=()=>[['all','All projects'],...wp().map(p=>[p.id,p.name])];
const resourceNames=['Project brief','Submission guidelines','Reference materials'];
function sidebar(){
  const w=ws(),module=currentModule(),scoped=workspaceModules.includes(module),needsWorkspace=scoped&&!w;
  let body='';
  const switcher=w&&scoped?'<button class="workspace-switch" data-act="contextWorkspace" aria-label="Switch workspace" aria-expanded="'+!!state.contextPicker+'">'+mini(w)+'<span class="ws-text"><strong>'+e(w.name)+'</strong></span>'+i('down',true)+'</button>'+(state.contextPicker?'<div class="workspace-options">'+workspaceList('switchContextWorkspace')+'</div>':''):'';
  if(module==='workspaces'||needsWorkspace)return '';
  if(module==='overview')body=contextGroup('',contextItem(isManager()?'Needs your review':'Next assignments','assignment','contextAnchor:dashboard-attention',state.contextAnchor==='dashboard-attention')+contextItem('Project progress','project','contextAnchor:dashboard-progress',state.contextAnchor==='dashboard-progress')+contextItem('Recent activity','history','contextAnchor:dashboard-activity',state.contextAnchor==='dashboard-activity'));
  else if(module==='projects')body=projectOptions().map(([v,l])=>contextItem(l,'project','context:projectFilter:'+v,state.projectFilter===v)).join('');
  else if(module==='tasks')body=contextFilter('projectFilter','By project',projectOptions(),'project')+contextFilter('deadline','Deadlines',[['all','All deadlines'],['overdue','Overdue'],['today','Due today'],['soon','Due soon'],['upcoming','Upcoming'],['none','No deadline']],'calendar');
  else if(module==='assignments'){const ts=visibleTasks();body=contextFilter('assignmentTab','Status',['Upcoming','Pending review','Past due','Completed'].map(g=>[g,g,ts.filter(t=>category(t)===g).length]),'assignment')+contextFilter('projectFilter','By project',projectOptions(),'project');}
  else if(module==='reviews'){const rs=reviewList();body=contextFilter('reviewTab','Status',['Awaiting review','Revision required','Approved'].map(g=>[g,g,rs.filter(s=>reviewGroup(s)===g).length]),'review')+contextFilter('projectFilter','By project',projectOptions(),'project');}
  else if(module==='channels')body=channelMenu()+(isManager()?'<div class="context-create">'+btn('New channel','discussion:new','outline','plus')+'</div>':'');
  else if(module==='resources')body=contextFilter('resourceFilter','',[['all','All resources'],...resourceNames.map(n=>[n,n])],'file');
  else if(module==='members')body=contextGroup('People',contextItem('Members','users','context:memberTab:Members',state.memberTab!=='Invitations',roster(state.ws).length)+(isManager()?contextItem('Invitations','send','context:memberTab:Invitations',state.memberTab==='Invitations',invitations(state.ws).length):''))+(state.memberTab!=='Invitations'?contextFilter('memberRole','Roles',[['all','All roles'],['Teacher','Teachers'],['Student','Students']],'users'):'');
  else if(module==='calendar')body=contextGroup('View',['month','week','agenda'].map(v=>contextItem(v[0].toUpperCase()+v.slice(1),'calendar','contextCalendar:'+v,state.calendarView===v)).join(''))+contextFilter('calendarWorkspace','Workspaces',[['all','All workspaces'],...allowedWorkspaces().map(x=>[x.id,x.name])],'grid')+contextFilter('calendarStatus','Deadlines',[['all','All statuses'],...Object.entries(calendarStatusLabels)],'clock');
  else if(module==='notifications'){const ns=notificationList();body=contextFilter('notificationTab','Inbox',[['All','All notifications',ns.length],['Unread','Unread',unreadNotifications().length]],'bell')+contextFilter('notificationWorkspace','Workspaces',[['all','All workspaces'],...allowedWorkspaces().map(x=>[x.id,x.name])],'grid');}
  else if(module==='settings')body=contextGroup('',contextItem('Profile','users','contextAnchor:settings-profile',state.contextAnchor==='settings-profile')+contextItem('Preview role','settings','contextAnchor:settings-role',state.contextAnchor==='settings-role')+contextItem('Reset demo','history','contextAnchor:settings-reset',state.contextAnchor==='settings-reset'));
  return '<aside class="sidebar '+(state.menu?'open':'')+'" aria-label="'+e(sectionNames[module]||'Workspace')+' navigation"><div class="context-title"><h2>'+e(sectionNames[module]||'Workspace')+'</h2><button class="iconbtn context-close" data-act="menu" aria-label="Close navigation">'+i('close')+'</button></div><div class="side-scroll">'+switcher+body+'</div></aside>';
}
function topbar(){let w=ws();let label=({workspaces:'My workspaces',overview:'Dashboard',assignments:'Assignments',assignment:'Assignment details',submit:'Submit work',reviews:'Reviews',review:'Submission review',projects:'Projects',tasks:'Tasks',members:'Members',channels:'Channels',resources:'Resources',settings:'Settings',notifications:'Notifications',calendar:'Calendar'})[state.page];let name=state.role==='student'?'Dara Sok':'Ms. Sopheak';let compact=['calendar','notifications'].includes(state.page);let tools=state.page==='calendar'?'<div class="header-calendar-legend">'+calendarLegend()+'</div>':state.page==='notifications'&&unreadNotifications().length?'<button class="btn outline header-mark-read" data-act="notificationReadAll" aria-label="Mark all as read" title="Mark all as read">'+i('check',true)+'<span>Mark all as read</span></button>':'';return '<header class="topbar"><div class="crumb"><button class="iconbtn mobile-menu" aria-label="Open menu" data-act="menu">'+i('menu')+'</button>'+(w&&workspaceModules.includes(currentModule())?'<button class="workspace-crumb desktop-only" data-act="nav:overview" title="Workspace dashboard">'+e(w.name)+'</button><span class="desktop-only crumb-divider">'+i('chevron',true)+'</span>':'')+'<h1 class="top-title '+(compact?'compact-title':'')+'">'+e(label)+'</h1>'+tools+'</div><div class="top-actions"><div class="role-switch" aria-label="Demo role"><button data-act="role:student" aria-pressed="'+(state.role==='student')+'" class="'+(state.role==='student'?'on':'')+'">Student</button><button data-act="role:teacher" aria-pressed="'+(state.role==='teacher')+'" class="'+(state.role==='teacher'?'on':'')+'">Teacher</button></div><button class="profile" data-act="nav:settings" aria-label="Profile settings">'+avatar(name,state.role==='teacher'?'pink':'')+'<div class="profile-text"><div class="name">'+e(name)+'</div></div></button></div></header>'}
function gallery(){let items=workspaces.filter(w=>state.role==='teacher'||roster(w.id).some(m=>m.id==='dara')).filter(w=>w.name.toLowerCase().includes(state.query.toLowerCase())).filter(w=>state.workspaceTab!=='Teaching'||w.owner==='Ms. Sopheak');const actions=btn('Join workspace','modal:join','outline','join')+(state.role==='teacher'?btn('Create workspace','modal:createWorkspace','primary','plus'):'');return '<div class="toolbar workspace-toolbar">'+search('Search workspaces')+'<div class="push"></div>'+seg('workspaceView',[['grid','Grid view','grid'],['list','List view','list']],state.workspaceView)+'<div class="actions">'+actions+'</div></div>'+(state.role==='teacher'?tabs('workspaceTab',['All workspaces','Teaching'],state.workspaceTab):'')+'<div class="section-head"><span class="small muted">'+items.length+' workspaces</span></div>'+(items.length?'<div class="workspace-'+state.workspaceView+'">'+items.map(w=>'<button class="panel workspace-card" data-act="open:'+w.id+'" style="--tile:'+w.tile+';--ink:'+w.ink+'"><div class="tile-banner"><span class="tile-icon">'+e(w.code)+'</span></div><div class="workspace-card-content"><div class="row"><h3>'+e(w.name)+'</h3>'+pill(state.role==='teacher'&&w.owner==='Ms. Sopheak'?'Owner':'Member',state.role==='teacher'&&w.owner==='Ms. Sopheak'?'blue':'')+'</div><div class="description">'+e(w.desc)+'<br>'+e(w.owner)+'</div></div><div class="workspace-card-foot"><span class="meta">'+i('users',true)+w.members+' members</span><span class="meta">'+i('project',true)+projects.filter(p=>p.ws===w.id).length+' projects</span></div></button>').join('')+'</div>':empty('No workspaces found','Try a different search.','grid'))}
function assignmentRow(t){let s=latest(t);return '<button class="item-row click" data-act="assignment:'+t.id+'"><span class="item-icon '+dueStyle(t.due)+'">'+i('assignment')+'</span><span class="item-main"><strong>'+e(t.title)+'</strong><p>'+e(project(t.p).name)+'</p></span><span class="item-end">'+(s?.status==='Revision Required'?pill('Revision required','amber'):pill(dueText(t.due),dueStyle(t.due)))+i('chevron',true)+'</span></button>'}
function projectProgress(p){let pt=tasks.filter(t=>t.p===p.id);return pt.length?Math.floor(pt.filter(t=>t.status==='Completed').length*100/pt.length):0}
function projectMini(p){let n=projectProgress(p);return '<div class="project-mini click-area" data-area-act="projectTasks:'+p.id+'"><div class="row"><div style="display:flex;align-items:center;gap:9px;min-width:0">'+mini(p)+'<div><button class="name-button" data-act="projectTasks:'+p.id+'">'+e(p.name)+'</button><span class="tiny muted">'+e(p.status)+'</span></div></div><span class="small strong">'+n+'%</span></div><div class="progress"><div style="width:'+n+'%"></div></div></div>'}
function dashboard(){const teacher=isManager(), ts=visibleTasks(), ac=ts.filter(t=>category(t)==='Upcoming'), late=ts.filter(t=>category(t)==='Past due'), pending=ts.filter(t=>category(t)==='Pending review'), rev=reviewList().filter(s=>s.status==='Submitted'), overdue=wt().filter(t=>t.status!=='Completed'&&dayDiff(t.due)<0);let attention=teacher?rev.slice(0,4).map(s=>reviewRow(s)).join(''): [...late,...ac].sort((a,b)=>dayDiff(a.due)-dayDiff(b.due)).slice(0,4).map(assignmentRow).join('');return head('Dashboard')+'<div class="welcome-band"><div><h2>Hi, '+(teacher?'Sopheak':'Dara')+'.</h2></div>'+(teacher?btn('Review submissions','nav:reviews','primary','review'):btn('View assignments','nav:assignments','primary','assignment'))+'</div><div class="stats">'+(teacher?stat('Awaiting review',rev.length,'review','blue','Submissions to review','goReview:Awaiting review')+stat('Overdue tasks',overdue.length,'clock','red','Open tasks past their deadline','overdueTasks')+stat('Active projects',wp().filter(p=>p.status!=='Completed').length,'project','green','Projects in this workspace','nav:projects'):stat('Upcoming',ac.length,'calendar','','Assignments to work on','goAssignment:Upcoming')+stat('Pending review',pending.length,'clock','amber','Waiting for teacher feedback','goAssignment:Pending review')+stat('Past due',late.length,'alert','red','Assignments needing attention','goAssignment:Past due'))+'</div><div class="dashboard-grid"><section class="panel" id="dashboard-attention"><div class="panel-head"><h2>'+(teacher?'Needs your review':'Next assignments')+'</h2>'+btn('View all',teacher?'nav:reviews':'nav:assignments','ghost sm')+'</div>'+(attention||empty('All caught up','','check'))+'</section><section class="panel" id="dashboard-progress"><div class="panel-head"><h2>Project progress</h2>'+btn('View all','nav:projects','ghost sm')+'</div>'+(wp().map(projectMini).join('')||empty('No projects yet','','project'))+'</section></div><section class="section" id="dashboard-activity"><div class="section-head"><h2>Recent activity</h2></div><div class="panel">'+(reviewList().filter(s=>teacher||visibleTasks().some(t=>t.id===s.t)).slice(0,3).map(s=>'<div class="item-row"><span class="item-icon '+(s.status==='Approved'?'green':'')+'">'+i(s.status==='Submitted'?'send':'review')+'</span><span class="item-main"><strong>'+e(teacher?s.who+(s.status==='Submitted'?' submitted work':' has a reviewed submission'):(s.who==='Dara Sok'?(s.status==='Submitted'?'You submitted work':'Your submission was reviewed'):'A submission was updated'))+'</strong><p>'+e(task(s.t)?.title)+'</p></span><span class="small muted">'+shortDate(s.at)+'</span></div>').join('')||empty('No activity yet','','history'))+'</div></section>'}
function projectPage(){let pp=wp().filter(p=>(state.projectFilter==='all'||p.id===state.projectFilter)&&p.name.toLowerCase().includes(state.query.toLowerCase()));return '<div class="toolbar">'+search('Search projects')+'<div class="push"></div>'+(isManager()?btn('New project','modal:createProject','primary','plus'):'')+'</div><div class="project-grid">'+pp.map(p=>{let pt=tasks.filter(t=>t.p===p.id),n=projectProgress(p);return '<article class="panel project-card click-area" data-area-act="projectTasks:'+p.id+'"><div class="project-intro">'+mini(p)+'<div style="flex:1;min-width:0"><h3>'+e(p.name)+'</h3><p>'+e(p.desc)+'</p></div>'+pill(p.status)+'</div><div><div class="row"><span class="small muted">Progress</span><strong class="small">'+n+'%</strong></div><div class="progress"><div style="width:'+n+'%"></div></div><p class="tiny">'+pt.filter(t=>t.status==='Completed').length+'/'+pt.length+' tasks completed</p></div><div class="project-bottom"><div style="display:flex;align-items:center;gap:8px">'+memberAvatars(projectPeople(p.id))+'<span class="tiny muted">'+p.members+' members</span></div>'+'<div class="project-member-actions">'+btn('Members','memberModal:project:'+p.id,'outline sm','users')+btn('View tasks','projectTasks:'+p.id,'outline sm')+'</div>'+'</div></article>'}).join('')+'</div>'+(pp.length?'':empty('No projects found','Try changing your search.','project'))}
function filteredTasks(){let arr=visibleTasks().filter(t=>(t.title+' '+project(t.p).name).toLowerCase().includes(state.query.toLowerCase())&&(state.projectFilter==='all'||t.p===state.projectFilter)&&(state.priority==='all'||t.priority===state.priority)&&(state.deadline==='all'||(state.deadline==='overdue'&&t.status!=='Completed'&&dayDiff(t.due)<0)||(state.deadline==='today'&&t.status!=='Completed'&&dayDiff(t.due)===0)||(state.deadline==='soon'&&t.status!=='Completed'&&dayDiff(t.due)>0&&dayDiff(t.due)<=3)||(state.deadline==='upcoming'&&t.status!=='Completed'&&dayDiff(t.due)>3&&!!t.due)||(state.deadline==='none'&&!t.due)));if(state.sort==='date')arr.sort((a,b)=>dayDiff(a.due)-dayDiff(b.due));if(state.sort==='name')arr.sort((a,b)=>a.title.localeCompare(b.title));if(state.sort==='priority')arr.sort((a,b)=>['High','Medium','Low'].indexOf(a.priority)-['High','Medium','Low'].indexOf(b.priority));return arr}
const taskSelect=t=>'<select class="status-select field" data-task-status="'+t.id+'" aria-label="Status for '+e(t.title)+'">'+['Pending','In Progress','Completed'].map(v=>'<option '+(v===t.status?'selected':'')+'>'+v+'</option>').join('')+'</select>';
function tasksPage(){let ts=filteredTasks(), all=visibleTasks();return '<div class="toolbar">'+search('Search tasks')+field('projectFilter',[['all','All projects'],...wp().map(p=>[p.id,p.name])],state.projectFilter,'Project')+field('priority',[['all','All priorities'],['High','High'],['Medium','Medium'],['Low','Low']],state.priority,'Priority')+field('deadline',[['all','All deadlines'],['overdue','Overdue'],['today','Due today'],['soon','Due soon'],['upcoming','Upcoming'],['none','No deadline']],state.deadline,'Deadline')+field('sort',[['default','Default order'],['date','Due date'],['priority','Priority'],['name','Name (A–Z)']],state.sort,'Sort tasks')+'<div class="push"></div>'+seg('taskView',[['board','Board','board'],['list','List','list']],state.taskView)+(isManager()?wp().length?btn('New task','modal:createTask','primary','plus'):btn('New project','modal:createProject','primary','plus'):'')+'</div><div class="section-head"><span class="small muted">'+(ts.length===all.length?ts.length+' tasks':ts.length+' of '+all.length+' tasks')+'</span>'+((state.query||state.projectFilter!=='all'||state.priority!=='all'||state.deadline!=='all'||state.sort!=='default')?btn('Clear filters','clear','ghost sm'):'')+'</div>'+(state.taskView==='board'?'<div class="kanban">'+['Pending','In Progress','Completed'].map((s,k)=>'<div class="kanban-column"><div class="kanban-header"><span class="heading"><span class="statusdot '+['','blue','green'][k]+'"></span>'+s+'</span><span class="pill">'+ts.filter(t=>t.status===s).length+'</span></div>'+ts.filter(t=>t.status===s).map(t=>'<article class="kanban-card click-area" data-area-act="task:'+t.id+'"><div class="row"><span class="tiny muted">'+e(project(t.p).name)+'</span>'+pill(t.priority)+'</div><button class="name-button" data-act="task:'+t.id+'">'+e(t.title)+'</button><div class="foot"><span class="date-label '+(dayDiff(t.due)<0&&t.status!=='Completed'?'':'muted')+'">'+i('calendar',true)+shortDate(t.due)+'</span>'+memberAvatars(taskPeople(t.id))+'</div>'+(t.status!=='Completed'&&dueStyle(t.due)?pill(dueText(t.due),dueStyle(t.due)):'')+taskSelect(t)+'</article>').join('')+(ts.some(t=>t.status===s)?'':'<p class="small muted" style="padding:12px 4px">No tasks</p>')+'</div>').join('')+'</div>':'<div class="panel table-panel">'+(ts.length?'<table class="compact-table"><thead><tr><th>Task</th><th>Priority</th><th>Deadline</th><th>Status</th></tr></thead><tbody>'+ts.map(t=>'<tr class="click-area" data-area-act="task:'+t.id+'"><td class="first"><button class="name-button" data-act="task:'+t.id+'">'+e(t.title)+'</button><span class="cell-sub">'+e(project(t.p).name)+'</span></td><td>'+pill(t.priority)+'</td><td><span class="nowrap">'+shortDate(t.due)+'</span>'+((t.status!=='Completed'&&dueStyle(t.due))?'<span class="cell-sub">'+e(dueText(t.due))+'</span>':'')+'</td><td>'+taskSelect(t)+'</td></tr>').join('')+'</tbody></table>':empty('No tasks found','Try changing your filters.','tasks'))+'</div>')}
function assignments(){
 let ts=visibleTasks(),groups=['Upcoming','Pending review','Past due','Completed'],filtered=ts.filter(t=>category(t)===state.assignmentTab&&(t.title+' '+project(t.p).name).toLowerCase().includes(state.query.toLowerCase())&&(state.projectFilter==='all'||t.p===state.projectFilter)).sort((a,b)=>dayDiff(a.due)-dayDiff(b.due));
 return head('My assignments')+tabs('assignmentTab',groups.map(g=>[g,ts.filter(t=>category(t)===g).length]),state.assignmentTab)+'<div class="toolbar">'+search('Search assignments')+field('projectFilter',[['all','All projects'],...wp().map(p=>[p.id,p.name])],state.projectFilter,'Project')+'</div><div class="assignment-list">'+(filtered.length?filtered.map(t=>{let s=latest(t),status=s?.status==='Revision Required'?'Revision required':s?.status==='Submitted'?'Pending review':s?.status==='Approved'?'Approved':'Not submitted';return '<button class="panel purple-list-row" data-act="assignment:'+t.id+'"><span class="item-icon">'+i('assignment')+'</span><span class="item-main"><strong>'+e(t.title)+'</strong><p>'+e(project(t.p).name)+'</p></span><span class="list-status">'+(s?.status==='Revision Required'?pill(status,'amber'):'')+'<small>'+(t.due?'Due '+e(shortDate(t.due)):'No deadline')+(state.assignmentTab==='Past due'?' · '+e(dueText(t.due)):'')+'</small></span>'+i('chevron',true)+'</button>'}).join(''):empty('No '+state.assignmentTab.toLowerCase()+' assignments','','check'))+'</div>'
}
function fileChip(name,download=false){return '<div class="filechip">'+i('file',true)+'<span style="flex:1;min-width:0">'+e(name)+'</span>'+(download?'<button class="iconbtn" aria-label="Download '+e(name)+'" data-act="download:'+e(name)+'">'+i('download',true)+'</button>':'')+'</div>'}
function evidence(s){return (s.notes?'<p style="white-space:pre-wrap;overflow-wrap:anywhere">'+e(s.notes)+'</p>':'')+(s.files||[]).map(n=>fileChip(n,true)).join('')+(s.links||[]).map(l=>'<div class="filechip">'+i('link',true)+'<a href="'+e(l)+'" rel="noopener noreferrer" target="_blank" style="overflow-wrap:anywhere">'+e(l)+'</a></div>').join('')}
function feedback(s){return s?.feedback?'<div class="feedback '+(s.status==='Approved'?'good':'')+'"><strong>Feedback from '+e(s.reviewer||'your teacher')+'</strong><p>'+e(s.feedback)+'</p></div>':''}
function assignmentDetail(){let t=task(state.detail);if(!t)return empty('Assignment unavailable','Return to assignments.');let p=project(t.p),s=latest(t),history=ownSub(t), status=s?.status,revision=status==='Revision Required',completed=status==='Approved',pending=status==='Submitted',canSubmit=!completed&&!pending;let title=completed?'Work approved':pending?'Submitted for review':revision?'Revision requested':'Ready to submit?';let body=completed?'':pending?'Feedback will appear here.':revision?'Check the feedback before resubmitting.':'Attach files, links or notes.';return '<div class="detail-wrap"><button class="back" data-act="'+(state.calendarBack?'nav:calendar':'returnList:assignments')+'">'+i('back',true)+(state.calendarBack?'Calendar':'All assignments')+'</button><header class="detail-head"><div class="context">'+i('project',true)+e(p.name)+'</div><h1>'+e(t.title)+'</h1><div class="metadata"><span class="date-label">'+i('calendar',true)+'Due '+fmt(t.due)+'</span>'+pill(completed?'Approved':pending?'Pending review':revision?'Revision required':dayDiff(t.due)<0?'Past due':'Not submitted',completed?'green':pending?'blue':revision?'amber':dayDiff(t.due)<0?'red':'')+'</div></header><div class="detail-content"><section class="panel instructions"><h2>Instructions</h2><p>'+e(t.desc)+'</p>'+(t.requirements?.length?'<ul>'+t.requirements.map(r=>'<li>'+e(r)+'</li>').join('')+'</ul>':'')+'</section><section class="panel work-panel'+(canSubmit&&!state.form?' click-area" data-area-act="showSubmit':'')+'"><h2 style="margin-bottom:16px">Your work</h2><div class="work-state"><span class="item-icon '+(completed?'green':revision?'amber':'')+'">'+i(completed?'check':pending?'clock':revision?'alert':'upload')+'</span><div><h3>'+title+'</h3>'+(body?'<p>'+body+'</p>':'')+'</div></div>'+feedback(s)+(canSubmit?(state.form?'<p>Add your work on the next page.</p>':btn(revision?'Resubmit work':'Submit work','showSubmit','primary','upload')):'<div style="margin-top:14px">'+evidence(s)+'</div>')+'</section>'+(history.length?'<section class="panel"><button class="disclosure" data-act="history" aria-expanded="'+state.history+'"><span>'+i('history',true)+' &nbsp; Submission history ('+history.length+')</span>'+i(state.history?'down':'chevron',true)+'</button>'+(state.history?history.map(s=>'<div class="history-item"><div class="row"><strong class="small">Attempt '+s.attempt+' · '+shortDate(s.at)+'</strong>'+pill(s.status)+'</div>'+evidence(s)+feedback(s)+'</div>').join(''):'')+'</section>':'')+'</div></div>'}
function submissionPage(){let t=task(state.detail);if(!t)return empty('Assignment unavailable','Return to assignments.');if(['Approved','Submitted'].includes(latest(t)?.status))return assignmentDetail();let p=project(t.p);return '<div class="detail-wrap"><button class="back" data-act="cancelSubmit">'+i('back',true)+'Back to assignment</button><header class="detail-head"><div class="context">'+i('project',true)+e(p.name)+'</div><h2 class="record-title">'+e(t.title)+'</h2><div class="metadata">Due '+fmt(t.due)+'</div></header><div class="submit-layout"><section class="panel work-panel">'+'<form id="submit-form"><div class="form-field"><label for="notes">Notes (optional)</label><textarea id="notes" name="notes" maxlength="2000" placeholder="Add a short note about your work…"></textarea></div><div class="form-field"><label for="files">Attachments</label><label class="upload upload-area" for="files">'+i('upload')+'<p><strong>Choose files</strong></p><span id="file-summary" class="tiny muted" aria-live="polite"></span><input id="files" aria-label="Attachments" type="file" multiple></label></div><div class="form-field"><label for="link">Link (optional)</label><input type="url" id="link" placeholder="https://…"></div><p class="tiny muted">Add a file, link or note. Demo only — no file upload.</p><div class="form-actions">'+btn('Cancel','cancelSubmit','outline')+'<button class="btn primary" type="submit">'+i('send',true)+'Submit work</button></div></form>'+'</section><aside class="panel instructions"><h2>Requirements</h2><p>'+e(t.desc)+'</p><div class="metadata">'+pill('Attempt '+((latest(t)?.attempt||0)+1))+'</div>'+(t.requirements?.length?'<ul>'+t.requirements.map(r=>'<li>'+e(r)+'</li>').join('')+'</ul>':'')+'</aside></div></div>'}

function reviewRow(s){let t=task(s.t);return '<button class="item-row click" data-act="review:'+s.id+'">'+avatar(s.who,'teal')+'<span class="item-main"><strong>'+e(t.title)+'</strong><p>'+e(s.who)+' · '+e(project(t.p).name)+'</p></span><span class="item-end"><span class="tiny muted">'+shortDate(s.at)+'</span>'+i('chevron',true)+'</span></button>'}
function reviews(){
 let rs=reviewList(),groups=['Awaiting review','Revision required','Approved'],filtered=rs.filter(s=>reviewGroup(s)===state.reviewTab&&(task(s.t).title+' '+s.who+' '+project(task(s.t).p).name).toLowerCase().includes(state.query.toLowerCase())&&(state.projectFilter==='all'||task(s.t).p===state.projectFilter));
 return head('Reviews')+tabs('reviewTab',groups.map(g=>[g,rs.filter(s=>reviewGroup(s)===g).length]),state.reviewTab)+'<div class="toolbar">'+search('Search submissions')+field('projectFilter',[['all','All projects'],...wp().map(p=>[p.id,p.name])],state.projectFilter,'Project')+'</div><div class="assignment-list">'+(filtered.length?filtered.map(s=>'<button class="panel purple-list-row" data-act="review:'+s.id+'">'+avatar(s.who,'teal')+'<span class="item-main"><strong>'+e(task(s.t).title)+'</strong><p>'+e(s.who)+' · '+e(project(task(s.t).p).name)+' · Attempt '+s.attempt+'</p></span><span class="list-status"><small>'+e(shortDate(s.at))+'</small></span>'+i('chevron',true)+'</button>').join(''):empty('No submissions here','','review'))+'</div>'
}
function reviewDetail(){let s=submissions.find(s=>s.id===state.detail),t=task(s?.t);if(!s||!t)return empty('Submission unavailable','Return to reviews.');let p=project(t.p),hist=submissions.filter(a=>a.t===t.id&&a.who===s.who&&a.id!==s.id).sort((a,b)=>b.attempt-a.attempt);return '<div class="detail-wrap"><button class="back" data-act="returnList:reviews">'+i('back',true)+'All reviews</button><header class="detail-head"><div class="context">'+i('project',true)+e(p.name)+'</div><h1>'+e(t.title)+'</h1><div class="metadata">'+avatar(s.who,'teal')+'<strong>'+e(s.who)+'</strong><span>Attempt '+s.attempt+' · Submitted '+shortDate(s.at)+'</span>'+pill(s.status)+'</div></header><div class="detail-content"><section class="panel instructions"><h2>Submitted work</h2>'+evidence(s)+'</section><section class="panel work-panel"><h2>Review decision</h2>'+(s.status==='Submitted'?'<p>Feedback is required for revisions.</p><form id="review-form"><div class="form-field"><label for="decision">Decision</label><select class="field" id="decision" required><option value="">Select a decision</option><option value="Approved">Approve work</option><option value="Revision Required">Request revision</option></select></div><div class="form-field"><label for="feedback">Feedback</label><textarea id="feedback" placeholder="Add feedback…" maxlength="2000"></textarea></div><div class="form-actions"><button type="submit" class="btn primary">'+i('check',true)+'Save review</button></div></form>':feedback(s)||'<p>This submission has been reviewed.</p>')+'</section>'+(hist.length?'<section class="panel"><button class="disclosure" data-act="history" aria-expanded="'+state.history+'"><span>'+i('history',true)+' &nbsp; Previous attempts ('+hist.length+')</span>'+i(state.history?'down':'chevron',true)+'</button>'+(state.history?hist.map(a=>'<div class="history-item"><div class="row"><strong>Attempt '+a.attempt+'</strong>'+pill(a.status)+'</div>'+evidence(a)+feedback(a)+'</div>').join(''):'')+'</section>':'')+'<section class="panel"><details><summary class="disclosure">Assignment instructions</summary><div class="instructions"><p>'+e(t.desc)+'</p></div></details></section></div></div>'}
// UI.8 — local prototype membership and invitation state.
const memberPeople=[
  {id:'dara',name:'Dara Sok',email:'dara.sok@example.edu',role:'Student',color:''},
  {id:'srey',name:'Sreyneang Lim',email:'sreyneang.lim@example.edu',role:'Student',color:'teal'},
  {id:'vich',name:'Vicheka Chan',email:'vicheka.chan@example.edu',role:'Student',color:'orange'},
  {id:'sovann',name:'Sovann Meas',email:'sovann.meas@example.edu',role:'Student',color:'pink'},
  {id:'nita',name:'Nita Heng',email:'nita.heng@example.edu',role:'Student',color:'teal'},
  {id:'rith',name:'Rith Chea',email:'rith.chea@example.edu',role:'Student',color:''},
  {id:'teacher2',name:'Mr. Piseth',email:'piseth@example.edu',role:'Teacher',color:'pink'}
];
const membershipKey='sthapna-ui8-members-v1';
let membership={rosters:{},projects:{},tasks:{},invites:{},codes:{}};
try{const m=JSON.parse(localStorage.getItem(membershipKey));if(m&&['rosters','projects','tasks','invites','codes'].every(k=>m[k]&&typeof m[k]==='object'))membership=m}catch{}
const ownerPerson=w=>({id:'owner',name:w.owner,email:w.owner.toLowerCase().replace(/[^a-z]/g,'')+'@example.edu',role:'Teacher',color:'pink',owner:true});
function roster(wid){
  const w=workspaces.find(x=>x.id===wid);if(!w)return [];
  if(!membership.rosters[wid])membership.rosters[wid]=seedWS.some(x=>x.id===wid)?memberPeople.map(x=>x.id):[];
  return [ownerPerson(w),...memberPeople.filter(x=>membership.rosters[wid].includes(x.id))];
}
function projectPeople(pid){
  const p=project(pid);if(!p)return [];
  const available=roster(p.ws).filter(x=>!x.owner);
  if(!membership.projects[pid])membership.projects[pid]=seedP.some(x=>x.id===pid)?available.slice(0,Math.max(1,p.members||3)).map(x=>x.id):[];
  return available.filter(x=>membership.projects[pid].includes(x.id));
}
function taskPeople(tid){
  const t=task(tid);if(!t)return [];
  const available=projectPeople(t.p);
  if(!membership.tasks[tid])membership.tasks[tid]=seedT.some(x=>x.id===tid)?available.filter(x=>t.id==='t8'?x.id==='srey':(['dara',t.id==='t3'?'vich':'srey'].includes(x.id))).map(x=>x.id):[];
  return available.filter(x=>membership.tasks[tid].includes(x.id));
}
function invitations(wid){return membership.invites[wid]??(membership.invites[wid]=[])}
function inviteCode(wid){return membership.codes[wid]??(membership.codes[wid]='CLASS-'+wid.toUpperCase().slice(0,6)+'7Q')}
function saveMembership(){
  workspaces.forEach(w=>{w.members=roster(w.id).length});projects.forEach(p=>{p.members=projectPeople(p.id).length});tasks.forEach(t=>taskPeople(t.id));
  try{localStorage.setItem(membershipKey,JSON.stringify(membership))}catch{}
}
function person(id){return roster(state.ws).find(x=>x.id===id)}
function personRow(m,action,extra=''){
  return '<div class="member-row"><button class="member-person" data-act="'+e(action)+'">'+avatar(m.name,m.color)+'<span class="member-copy"><strong>'+e(m.name)+(m.id==='dara'&&state.role==='student'?' <span class="muted">(you)</span>':'')+'</strong><span>'+e(m.email)+'</span></span></button>'+pill(m.owner?'Owner':m.role,m.owner?'blue':'')+extra+'</div>';
}
function memberAvatars(list){return '<div class="avatars">'+list.slice(0,3).map(m=>avatar(m.name,m.color)).join('')+'</div>'}
function members(){
  const list=roster(state.ws), manager=isManager(), pending=invitations(state.ws);
  const tab=manager&&state.memberTab==='Invitations'?'Invitations':'Members';
  const q=state.query.trim().toLowerCase();
  const filtered=list.filter(m=>[m.name,m.email,m.role].some(v=>v.toLowerCase().includes(q))).filter(m=>state.memberRole==='all'||!state.memberRole||m.role===state.memberRole);
  const invites=pending.filter(m=>m.email.toLowerCase().includes(q));
  return (manager?tabs('memberTab',[['Members',list.length],['Invitations',pending.length]],tab):'')+
    '<div class="toolbar">'+search(tab==='Members'?'Search members':'Search invitations')+(tab==='Members'?field('memberRole',[['all','All roles'],['Teacher','Teachers'],['Student','Students']],state.memberRole||'all','Filter members by role'):'')+'<div class="push"></div>'+(manager?'<div class="actions">'+btn('Join code','memberModal:code','outline','join')+btn('Invite member','memberModal:invite','primary','plus')+'</div>':'')+'</div>'+
    '<div class="panel member-directory"><div class="member-table-head"><span>'+ (tab==='Members'?'Name':'Email address')+'</span><span>'+ (tab==='Members'?'Role':'Status')+'</span><span></span></div>'+
    (tab==='Members'?(filtered.length?filtered.map(m=>personRow(m,'memberModal:person:'+m.id,manager&&!m.owner?btn('Remove','memberModal:removeWorkspace:'+m.id,'ghost sm','','aria-label="Remove '+e(m.name)+'"'):'<span class="member-action-placeholder"></span>')).join(''):empty('No members found','Try another search or role.','users')):(invites.length?invites.map(m=>'<div class="member-row"><div class="member-person">'+avatar(m.email.split('@')[0])+'<span class="member-copy"><strong>'+e(m.email)+'</strong><span>'+e(m.role)+' · Invited '+shortDate(m.at)+'</span></span></div>'+pill('Pending','amber')+btn('Cancel invite','memberAction:cancelInvite:'+m.id,'ghost sm')+'</div>').join(''):empty('No pending invitations','Invite someone to join this workspace.','users')))+ '</div>';
}
function openMemberModal(type,id,extra){
  if(!ws())return;
  if(['invite','code','removeWorkspace'].includes(type)&&!isManager())return;
  if(type==='person'&&!person(id))return;
  if(type==='project'&&project(id)?.ws!==state.ws)return;
  if(type==='taskPeople'&&project(task(id)?.p)?.ws!==state.ws)return;
  state.modal={type:'member',kind:type,id,extra};render();$('.modal [data-member-focus],.modal input,.modal button')?.focus();
}
function memberModalContent(){
  const {kind,id,extra}=state.modal,manager=isManager(),w=ws(),m=person(id);
  if(!w)return ['Members',''];
  if(kind==='invite'&&manager)return ['Invite a member','<p>Invite to '+e(w.name)+'.</p><form id="member-invite-form"><div class="form-field"><label for="invite-email">Email address</label><input id="invite-email" type="email" required maxlength="150" placeholder="name@example.edu"></div><div class="form-field"><label for="invite-role">Role</label><select id="invite-role" class="field"><option>Student</option><option>Teacher</option></select></div><p class="tiny">Prototype only — no email will be sent.</p><div class="form-actions">'+btn('Cancel','closeModal')+'<button type="submit" class="btn primary">Send invitation</button></div></form>'];
  if(kind==='code'&&manager)return ['Workspace join code','<p>Share to invite members to '+e(w.name)+'.</p><div class="invite-code"><strong>'+e(inviteCode(w.id))+'</strong>'+btn('Copy code','memberAction:copy','outline sm')+'</div><p class="tiny muted">Regenerating replaces this demo code.</p><div class="form-actions">'+btn('Regenerate code','memberModal:regenerate','outline')+btn('Done','closeModal','primary')+'</div>'];
  if(kind==='regenerate'&&manager)return ['Replace join code?','<p>The old code will no longer work. Existing members will stay in the workspace.</p><div class="form-actions">'+btn('Cancel','memberModal:code')+btn('Regenerate','memberAction:regenerate','primary')+'</div>'];
  if(kind==='person'&&m){const pp=wp().filter(p=>m.owner||projectPeople(p.id).some(x=>x.id===m.id));return ['Member details','<div class="member-profile">'+avatar(m.name,m.color)+'<div><h3>'+e(m.name)+'</h3><p>'+e(m.email)+'</p>'+pill(m.owner?'Workspace owner':m.role,m.owner?'blue':'')+'</div></div><div class="member-divider"><h3>Projects ('+pp.length+')</h3>'+(pp.length?pp.map(p=>'<div class="member-project-line">'+mini(p)+'<span>'+e(p.name)+'</span></div>').join(''):'<p>No project assignments yet.</p>')+'</div><div class="form-actions">'+btn('Close','closeModal')+'</div>']}
  if(kind==='removeWorkspace'&&manager&&m&&!m.owner)return ['Remove '+m.name+'?','<p>They will lose access to '+e(w.name)+' and be removed from its project and task assignments. Previous submissions remain in history.</p><div class="form-actions">'+btn('Cancel','closeModal')+btn('Remove member','memberAction:removeWorkspace:'+m.id,'danger')+'</div>'];
  if(kind==='project'||kind==='taskPeople'){
    const t=kind==='taskPeople'?task(id):null,p=t?project(t.p):project(id);
    if(!p||p.ws!==w.id)return ['Members','<p>Unavailable.</p>'];
    const current=t?taskPeople(id):projectPeople(id),available=(t?projectPeople(p.id):roster(w.id).filter(x=>!x.owner)).filter(x=>!current.some(y=>y.id===x.id));
    const qualifier=t?'task':'project';
    const rows=current.map(x=>personRow(x,'memberModal:person:'+x.id,manager?btn('Remove','memberModal:removeAssignment:'+id+':'+kind+'~'+x.id,'ghost sm','','aria-label="Remove '+e(x.name)+'"'):'')).join('');
    return [t?'Task assignees':'Project members','<p class="member-context">'+e(t?t.title:p.name)+'</p><div class="member-divider"><h3>Assigned members ('+current.length+')</h3><div class="member-assigned">'+(rows||'<p class="member-empty">No members assigned.</p>')+'</div></div>'+(manager?'<div class="member-divider"><h3>Add '+qualifier+' member</h3>'+(available.length?'<form id="member-assign-form" data-kind="'+kind+'" data-id="'+e(id)+'"><div class="member-add"><select class="field" id="member-select" required aria-label="Select member"><option value="">Select a member</option>'+available.map(x=>'<option value="'+e(x.id)+'">'+e(x.name)+' — '+e(x.role)+'</option>').join('')+'</select><button type="submit" class="btn primary">Add</button></div></form>':'<p>All eligible members are assigned.</p>')+(t?'<p class="tiny">Only project members can be assigned to this task.</p>':'')+'</div>':'')+'<div class="form-actions">'+(t?btn('Back to task','task:'+id):btn('Close','closeModal'))+'</div>'];
  }
  if(kind==='removeAssignment'&&manager){
    const [source,mid]=String(extra).split('~'),x=person(mid),p=source==='project'?project(id):project(task(id)?.p);
    if(x&&p?.ws===w.id)return ['Remove '+x.name+'?','<p>'+ (source==='project'?'Removing this project member also removes their task assignments in this project.':'This removes the member from this task only.')+'</p><div class="form-actions">'+btn('Cancel','memberModal:'+source+':'+id)+btn('Remove member','memberAction:removeAssignment:'+id+':'+extra,'danger')+'</div>'];
  }
  return ['Members','<p>Member information is unavailable.</p>'];
}
function memberAction(action,id,extra){
  if(!isManager()||!ws())return;
  if(action==='copy'){navigator.clipboard?.writeText(inviteCode(state.ws)).then(()=>toast('Join code copied')).catch(()=>toast('Select and copy the displayed code.'));return}
  if(action==='regenerate'){membership.codes[state.ws]='CLASS-'+crypto.randomUUID().slice(0,6).toUpperCase();openMemberModal('code');toast('Join code regenerated');return}
  if(action==='cancelInvite'){membership.invites[state.ws]=invitations(state.ws).filter(x=>x.id!==id);render();toast('Invitation cancelled');return}
  if(action==='removeWorkspace'&&person(id)&&id!=='owner'){
    membership.rosters[state.ws]=membership.rosters[state.ws].filter(x=>x!==id);
    wp().forEach(p=>{membership.projects[p.id]=(membership.projects[p.id]||[]).filter(x=>x!==id);tasks.filter(t=>t.p===p.id).forEach(t=>{membership.tasks[t.id]=(membership.tasks[t.id]||[]).filter(x=>x!==id)})});
    state.modal=null;render();toast('Member removed from workspace');return;
  }
  if(action==='removeAssignment'){
    const [source,mid]=String(extra).split('~'),p=source==='project'?project(id):project(task(id)?.p);
    if(!p||p.ws!==state.ws)return;
    if(source==='project'){membership.projects[id]=membership.projects[id].filter(x=>x!==mid);tasks.filter(t=>t.p===id).forEach(t=>{membership.tasks[t.id]=(membership.tasks[t.id]||[]).filter(x=>x!==mid)})}
    else if(source==='taskPeople')membership.tasks[id]=membership.tasks[id].filter(x=>x!==mid);else return;
    openMemberModal(source,id);toast('Member removed');return;
  }
}
function submitMemberForm(form){
  if(!isManager()||!ws())return;
  if(form.id==='member-invite-form'){
    const email=$('#invite-email').value.trim().toLowerCase(),role=$('#invite-role').value;
    if(roster(state.ws).some(x=>x.email===email)||invitations(state.ws).some(x=>x.email===email)){toast('This person is already a member or has a pending invitation.');return}
    invitations(state.ws).push({id:crypto.randomUUID(),email,role,at:new Date().toISOString()});state.modal=null;state.page='members';state.memberTab='Invitations';state.query='';render();toast('Demo invitation created');return;
  }
  const {kind,id}=form.dataset,mid=$('#member-select').value,t=kind==='taskPeople'?task(id):null,p=t?project(t.p):project(id);
  if(!p||p.ws!==state.ws||!mid)return;
  const eligible=t?projectPeople(p.id):roster(state.ws).filter(x=>!x.owner),current=t?taskPeople(id):projectPeople(id);
  if(!eligible.some(x=>x.id===mid)||current.some(x=>x.id===mid))return;
  (t?membership.tasks:membership.projects)[id].push(mid);openMemberModal(kind,id);toast('Member assigned');
}

// UI.9 — workspace-scoped, browser-local discussion prototype.
const discussionKey='sthapna-ui9-discussions-v1';
let discussions={};
try{const stored=JSON.parse(localStorage.getItem(discussionKey));if(stored&&typeof stored==='object'&&!Array.isArray(stored))discussions=stored}catch{}
let channelSelection={},channelExpanded={},replyTarget=null,discussionDrafts={};
const chatNow=()=>new Date().toISOString();
function getDiscussion(wid){
  const w=workspaces.find(x=>x.id===wid);if(!w)return null;
  if(!discussions[wid]){
    const owner=w.owner, sample=seedWS.some(x=>x.id===wid);
    discussions[wid]={channels:[
      {id:'announcements',name:'Announcements',description:'Important updates from your teacher.',kind:'announcement'},
      {id:'general',name:'general',description:'Talk about classwork and share team updates.',kind:'discussion'},
      {id:'help',name:'questions-and-help',description:'Ask questions and help each other.',kind:'discussion'}
    ],messages:sample?[
      {id:'welcome',channel:'general',who:owner,author:'teacher',body:'Welcome, everyone! Let’s use this space to share project updates and help each other stay on track.',at:day(-2)},
      {id:'progress',channel:'general',who:'Sreyneang Lim',author:'srey',body:'The project wireframes are ready for our next team meeting.',at:day(-1)},
      {id:'reply',channel:'general',who:'Dara Sok',author:'student',body:'Great! I’ll check them before we meet.',at:day(-1),reply:'progress'},
      {id:'first-announcement',channel:'announcements',who:owner,author:'teacher',title:'Project checkpoint this week',body:'Please update your task progress and submit your current work before our next class. Check Assignments for the relevant deadlines.',at:day(-1),pinned:true},
      {id:'first-question',channel:'help',who:'Vicheka Chan',author:'vich',body:'Can we submit a repository link instead of a ZIP file?',at:day(-1)},
      {id:'help-answer',channel:'help',who:owner,author:'teacher',body:'Yes, if the task instructions allow it. Make sure the link is accessible.',at:day(0),reply:'first-question'}
    ]:[]};
  }
  return discussions[wid];
}
function saveDiscussion(){try{localStorage.setItem(discussionKey,JSON.stringify(discussions))}catch{}}
function selectedChannel(){const d=getDiscussion(state.ws);if(!d)return null;return d.channels.find(c=>c.id===channelSelection[state.ws])||d.channels.find(c=>c.id==='general')||d.channels[0]}
const canWriteChannel=c=>Boolean(c&&ws()&&(c.kind==='discussion'||isManager()));
const chatRole=()=>state.role==='teacher'?(isManager()?'teacher':'teacher-member'):'student';
const chatName=()=>state.role==='teacher'?'Ms. Sopheak':'Dara Sok';
const chatTime=x=>new Intl.DateTimeFormat('en',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(new Date(x));
const chatInitial=(m)=>avatar(m.who,m.author==='teacher'?'pink':m.author==='srey'?'teal':m.author==='vich'?'orange':'');
const canEditPost=m=>m.author===chatRole();
function selectedDraft(){const c=selectedChannel();return c?discussionDrafts[state.ws+':'+c.id+':'+state.role]||'':''}
function announcementNotifications(){
  if(state.role!=='student')return [];
  return workspaces.filter(w=>roster(w.id).some(m=>m.id==='dara')).flatMap(w=>getDiscussion(w.id).messages.filter(m=>m.channel==='announcements').map(m=>({id:'announcement-'+w.id+'-'+m.id,ws:w.id,icon:'bell',tone:'blue',title:m.title||'New announcement',message:m.who+' posted an announcement.',at:m.at,read:m.id==='first-announcement',target:'announcement',targetId:m.id})));
}
function discussionRow(m,d,announcement){
  const parent=m.reply?d.messages.find(x=>x.id===m.reply):null;
  return '<article class="'+(announcement?'announcement-card':'discussion-message')+'" id="post-'+e(m.id)+'"><div class="discussion-message-main">'+chatInitial(m)+'<div class="discussion-message-copy"><div class="discussion-byline"><strong>'+e(m.who)+'</strong>'+(['teacher','teacher-member'].includes(m.author)?pill('Teacher','blue'):'')+'<time datetime="'+e(m.at)+'">'+e(chatTime(m.at))+'</time>'+(m.edited?'<span class="muted tiny">Edited</span>':'')+'</div>'+(m.pinned?'<span class="pinned-label">'+i('check',true)+' Pinned</span>':'')+(m.title?'<h3>'+e(m.title)+'</h3>':'')+(parent?'<div class="reply-quote"><strong>'+e(parent.who)+'</strong><span>'+e(parent.body)+'</span></div>':'')+'<p>'+e(m.body)+'</p></div></div><div class="discussion-message-actions">'+(!announcement?btn('Reply','discussion:reply:'+m.id,'ghost sm','chat'):'')+(isManager()?btn(m.pinned?'Unpin':'Pin','discussion:pin:'+m.id,'ghost sm'):'')+(canEditPost(m)?btn('Edit','discussion:edit:'+m.id,'ghost sm'):'')+((isManager()||canEditPost(m))?btn('Delete','discussion:delete:'+m.id,'ghost sm','','aria-label="Delete message by '+e(m.who)+'"'):'')+'</div></article>';
}
function channelMenu(){
  const d=getDiscussion(state.ws),c=selectedChannel();if(!d)return '';
  const item=x=>'<button class="nav context-item channel-subitem '+(x.id===c?.id?'active selected':'')+'" data-act="discussion:select:'+e(x.id)+'" '+(x.id===c?.id?'aria-current="page"':'')+'><span class="channel-subicon">'+(x.kind==='announcement'?i('bell',true):'#')+'</span><span class="context-item-label">'+e(x.name)+'</span></button>';
  return d.channels.filter(x=>x.kind==='announcement').map(item).join('')+d.channels.filter(x=>x.kind!=='announcement').map(item).join('');
}
function channels(){
  const d=getDiscussion(state.ws),c=selectedChannel();if(!d||!c)return empty('No channels','Create a discussion channel.','chat');
  const ann=c.kind==='announcement',posts=d.messages.filter(m=>m.channel===c.id),q=state.query.trim().toLowerCase();
  let shown=posts.filter(m=>[m.title,m.body,m.who].some(v=>String(v||'').toLowerCase().includes(q)));
  if(ann)shown.sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||Date.parse(b.at)-Date.parse(a.at));
  const parent=posts.find(m=>m.id===replyTarget);
  return '<div class="discussion-shell"><section class="discussion-content"><header class="discussion-header"><div class="discussion-heading"><span class="discussion-header-icon">'+(ann?i('bell'):'#')+'</span><div><h2>'+e(c.name)+'</h2></div></div><div class="discussion-header-actions">'+(ann&&isManager()?btn('New announcement','discussion:publish','primary sm','plus'):isManager()&&c.id!=='general'&&c.id!=='help'?btn('Channel settings','discussion:settings','outline sm','settings'):'')+'</div><div class="discussion-search">'+search(ann?'Search announcements':'Search messages')+'</div></header><div class="discussion-feed '+(ann?'announcement-feed':'')+'" id="discussion-feed" data-feed-key="'+e(JSON.stringify([state.ws,c.id,state.role,state.query]))+'" aria-label="'+(ann?'Announcements':'Messages')+'">'+(shown.length?shown.map(m=>discussionRow(m,d,ann)).join(''):empty(q?'No results':ann?'No announcements yet':'Start the discussion',q?'Try another search.':ann?'':'Write a message below.','chat'))+'</div>'+
  (!ann&&canWriteChannel(c)?'<form id="channel-form" class="discussion-composer">'+(parent?'<div class="composer-reply"><div><strong>Replying to '+e(parent.who)+'</strong><span>'+e(parent.body)+'</span></div>'+btn('Cancel reply','discussion:cancelReply','ghost sm')+'</div>':'')+'<div class="composer-bar"><textarea id="message" rows="1" maxlength="2000" required aria-label="Write a message" placeholder="Message #'+e(c.name)+'…">'+e(selectedDraft())+'</textarea><button type="submit" class="btn primary composer-send" aria-label="Send message" title="Send message">'+i('send')+'<span>Send</span></button></div></form>':ann&&!isManager()?'<div class="discussion-readonly">'+i('bell',true)+' Only teachers can post.</div>':'')+'</section></div>';
}
function openDiscussionModal(kind,id){state.menu=false;state.modal={type:'discussion',kind,id};render();$('.modal input,.modal textarea,.modal button')?.focus()}
function discussionModalContent(){
  const {kind,id}=state.modal,d=getDiscussion(state.ws),c=selectedChannel(),m=d?.messages.find(x=>x.id===id);
  if(!d||!c)return ['Channel unavailable',''];
  if(kind==='new'&&isManager())return ['Create channel','<form id="discussion-form" data-kind="new"><div class="form-field"><label for="channel-name">Channel name</label><input id="channel-name" required maxlength="40" placeholder="e.g. project-updates"></div><div class="form-field"><label for="channel-description">Description</label><textarea id="channel-description" maxlength="160" placeholder="What is this channel for?"></textarea></div><p>All workspace members can participate.</p><div class="form-actions">'+btn('Cancel','closeModal')+'<button class="btn primary" type="submit">Create channel</button></div></form>'];
  if(kind==='settings'&&isManager()&&!['general','help','announcements'].includes(c.id))return ['Channel settings','<form id="discussion-form" data-kind="settings"><div class="form-field"><label for="channel-name">Channel name</label><input id="channel-name" value="'+e(c.name)+'" required maxlength="40"></div><div class="form-field"><label for="channel-description">Description</label><textarea id="channel-description" maxlength="160">'+e(c.description)+'</textarea></div><div class="form-actions">'+btn('Delete channel','discussion:deleteChannel','danger')+'<button class="btn primary" type="submit">Save changes</button></div></form>'];
  if(kind==='deleteChannel'&&isManager())return ['Delete #'+c.name+'?','<p>Deletes this channel and its messages.</p><div class="form-actions">'+btn('Cancel','closeModal')+btn('Delete channel','discussion:confirmChannel','danger')+'</div>'];
  if((kind==='publish'&&isManager()&&c.kind==='announcement')||(kind==='edit'&&m&&canEditPost(m))){
    const ann=kind==='publish'||m?.channel==='announcements';
    return [kind==='publish'?'New announcement':'Edit '+(ann?'announcement':'message'),'<form id="discussion-form" data-kind="'+kind+'" data-id="'+e(id||'')+'">'+(ann?'<div class="form-field"><label for="announcement-title">Title</label><input id="announcement-title" maxlength="100" required value="'+e(m?.title||'')+'" placeholder="Announcement title"></div>':'')+'<div class="form-field"><label for="discussion-body">'+(ann?'Announcement':'Message')+'</label><textarea id="discussion-body" rows="5" required maxlength="2000" placeholder="Write your update…">'+e(m?.body||'')+'</textarea></div>'+(kind==='publish'?'<label class="checkline"><input id="announcement-pin" type="checkbox"> Pin this announcement</label>':'')+'<div class="form-actions">'+btn('Cancel','closeModal')+'<button class="btn primary" type="submit">'+(kind==='publish'?'Publish announcement':'Save changes')+'</button></div></form>'];
  }
  if(kind==='delete'&&m&&(isManager()||canEditPost(m)))return ['Delete '+(m.title?'announcement':'message')+'?','<p>Removes this post.</p><div class="form-actions">'+btn('Cancel','closeModal')+btn('Delete','discussion:confirmDelete:'+m.id,'danger')+'</div>'];
  return ['Unavailable','<p>Action unavailable.</p>'];
}
function discussionAction(a,id){
  const d=getDiscussion(state.ws),c=selectedChannel();if(!d||!c)return;
  const m=d.messages.find(x=>x.id===id&&x.channel===c.id);
  if(a==='toggle'){if(state.page!=='channels'){channelExpanded[state.ws]=true;navigate('channels')}else{channelExpanded[state.ws]=!(channelExpanded[state.ws]??true);render();document.querySelector('.channel-parent')?.focus()}return}
  if(a==='select'&&d.channels.some(x=>x.id===id)){channelSelection[state.ws]=id;channelExpanded[state.ws]=true;replyTarget=null;state.query='';if(state.page!=='channels')navigate('channels');else{state.menu=false;render()}document.querySelector('.channel-subitem.selected')?.focus();return}
  if(a==='reply'&&m&&canWriteChannel(c)){replyTarget=id;render();$('#message')?.focus();return}
  if(a==='cancelReply'){replyTarget=null;render();$('#message')?.focus();return}
  if(a==='pin'&&m&&isManager()){m.pinned=!m.pinned;saveDiscussion();render();toast(m.pinned?'Post pinned':'Post unpinned');return}
  if(a==='confirmDelete'&&m&&(isManager()||canEditPost(m))){d.messages=d.messages.filter(x=>x.id!==id);state.modal=null;saveDiscussion();render();toast('Post deleted');return}
  if(a==='confirmChannel'&&isManager()&&!['general','help','announcements'].includes(c.id)){d.channels=d.channels.filter(x=>x.id!==c.id);d.messages=d.messages.filter(x=>x.channel!==c.id);channelSelection[state.ws]='general';state.modal=null;saveDiscussion();render();toast('Channel deleted');return}
  if(['new','settings','publish','deleteChannel','edit','delete'].includes(a))openDiscussionModal(a,id);
}
function submitDiscussion(form){
  const d=getDiscussion(state.ws),c=selectedChannel();if(!d||!c)return;
  if(form.id==='channel-form'){
    const body=$('#message').value.trim();if(!body||!canWriteChannel(c)||c.kind!=='discussion')return;
    d.messages.push({id:crypto.randomUUID(),channel:c.id,who:chatName(),author:chatRole(),body,at:chatNow(),reply:replyTarget||undefined});replyTarget=null;discussionDrafts[state.ws+':'+c.id+':'+state.role]='';state.query='';saveDiscussion();render();$('#message')?.focus();$('#discussion-feed')?.lastElementChild?.scrollIntoView({block:'nearest'});return;
  }
  const kind=form.dataset.kind;
  if(['new','settings'].includes(kind)&&isManager()){
    const name=$('#channel-name').value.trim().toLowerCase().replace(/\s+/g,'-'),description=$('#channel-description').value.trim();
    if(!/^[a-z0-9][a-z0-9-]{0,39}$/.test(name)){toast('Use letters, numbers and hyphens for the channel name.');return}
    if(d.channels.some(x=>x.name.toLowerCase()===name&&(kind==='new'||x.id!==c.id))){toast('A channel with this name already exists.');return}
    if(kind==='new'){const id=crypto.randomUUID();d.channels.push({id,name,description,kind:'discussion'});channelSelection[state.ws]=id}else if(!['general','help','announcements'].includes(c.id)){c.name=name;c.description=description}
  }else if(kind==='publish'&&isManager()&&c.kind==='announcement'){
    const title=$('#announcement-title').value.trim(),body=$('#discussion-body').value.trim();if(!title||!body)return;
    d.messages.push({id:crypto.randomUUID(),channel:c.id,who:chatName(),author:'teacher',title,body,at:chatNow(),pinned:$('#announcement-pin').checked});
  }else if(kind==='edit'){
    const m=d.messages.find(x=>x.id===form.dataset.id&&x.channel===c.id);
    const body=$('#discussion-body').value.trim(),title=$('#announcement-title')?.value.trim();if(!m||!body||!canEditPost(m)||(m.title&&!title))return;
    m.body=body;if(title)m.title=title;m.edited=true;
  }else return;
  state.modal=null;saveDiscussion();render();toast(kind==='publish'?'Announcement published':kind==='new'?'Channel created':'Changes saved');
}

// UI.10: workspace-scoped resource library. Demo data is stored locally.
const resourceKey='sthapna-resources-v1';
const resourceLimit=1024*1024;
let resourceRecords={};
try{const stored=JSON.parse(localStorage.getItem(resourceKey)||'{}');if(stored&&typeof stored==='object'&&!Array.isArray(stored))resourceRecords=stored}catch{}
function resourceSeed(w){
  const common={date:day(-4),by:w.owner,kind:'file'};
  return [
    {...common,id:'brief',category:'Project brief',title:'Project brief',name:'project-brief.md',text:'# '+w.name+' — Project brief\n\nWork with your project team to plan, build and demonstrate a working solution.\n\n- Agree on the scope and milestones.\n- Assign tasks to team members.\n- Submit evidence of your work before the deadline.\n- Review feedback and revise as needed.\n'},
    {...common,id:'guidelines',category:'Submission guidelines',title:'Submission guidelines',name:'submission-guidelines.md',text:'# Submission guidelines\n\n- Include your completed work and a short note.\n- Attach relevant documents or a repository link.\n- Check the assignment requirements before submitting.\n- Respond to revision feedback with a new attempt.\n'},
    {...common,id:'references',category:'Reference materials',title:'Project checklist',name:'project-checklist.md',text:'# Project checklist\n\n- [ ] Understand the assignment\n- [ ] Plan deliverables\n- [ ] Build and test\n- [ ] Submit evidence\n- [ ] Review feedback\n'}
  ];
}
function currentResources(){return ws()?(Array.isArray(resourceRecords[state.ws])?resourceRecords[state.ws]:resourceSeed(ws())):[]}
const findResource=id=>currentResources().find(r=>r.id===id);
function saveResources(next){
  const updated={...resourceRecords,[state.ws]:next};
  try{localStorage.setItem(resourceKey,JSON.stringify(updated))}catch{throw new Error('Storage is full or unavailable. Try a smaller file.')}
  resourceRecords=updated;
}
function resourceUrl(v){try{const u=new URL(v);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password?u.href:null}catch{return null}}
const bytesLabel=n=>n>=1048576?(n/1048576).toFixed(1)+' MB':n>=1024?Math.ceil(n/1024)+' KB':n+' B';
function resourceMeta(r){return r.kind==='link'?'Link':(r.name.split('.').pop()||'File').toUpperCase()+' · '+bytesLabel(r.size??new Blob([r.text||'']).size)}
function resourceAccess(){return !authMode&&state.page==='resources'&&ws()&&allowedWorkspaces().some(w=>w.id===state.ws)}
function resourceDownload(r){
  if(r.kind==='link'){const url=resourceUrl(r.url);if(url)window.open(url,'_blank','noopener,noreferrer');else toast('Link unavailable');return}
  try{
    const content=r.base64?Uint8Array.from(atob(r.base64),x=>x.charCodeAt(0)):r.text||'';
    const url=URL.createObjectURL(new Blob([content],{type:'application/octet-stream'})),a=document.createElement('a');
    a.href=url;a.download=r.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)
  }catch{toast('Unable to download resource')}
}
function resources(){
  const q=state.query.trim().toLowerCase(),list=currentResources().filter(r=>(state.resourceFilter==='all'||r.category===state.resourceFilter)&&[r.title,r.name,r.category].some(v=>String(v||'').toLowerCase().includes(q)));
  const manager=isManager();
  return '<div class="toolbar resource-toolbar">'+search('Search resources')+'<div class="push"></div>'+(manager?btn('Add resource','resourceAction:add','primary','plus'):'')+'</div><div class="panel resource-table"><div class="resource-table-header"><span>Name</span><span>Added</span><span></span></div>'+
    (list.length?list.map(r=>'<article class="resource-row click-area" data-area-act="resourceAction:view:'+e(r.id)+'"><button class="resource-name" data-act="resourceAction:view:'+e(r.id)+'"><span class="item-icon">'+i(r.kind==='link'?'link':'file')+'</span><span class="resource-copy"><strong>'+e(r.title)+'</strong><small>'+e(resourceMeta(r))+'</small></span></button><time datetime="'+e(r.date)+'">'+e(shortDate(r.date))+'</time><div class="resource-actions"><button class="iconbtn" data-act="resourceAction:download:'+e(r.id)+'" aria-label="'+(r.kind==='link'?'Open link':'Download')+' '+e(r.title)+'" title="'+(r.kind==='link'?'Open link':'Download')+'">'+i(r.kind==='link'?'link':'download',true)+'</button>'+(manager?'<button class="iconbtn" data-act="resourceAction:edit:'+e(r.id)+'" aria-label="Edit '+e(r.title)+'" title="Edit">'+i('edit',true)+'</button>':'')+'</div></article>').join(''):empty('No resources found',q?'Try another search.':manager?'Add a resource to this category.':'','file'))+'</div>'
}
function openResourceModal(kind,id){
  if(!resourceAccess()||(['add','edit','delete'].includes(kind)&&!isManager()))return;
  state.menu=false;state.modal={type:'resource',kind,id};render();$('.modal input,.modal button')?.focus()
}
function resourceModalContent(){
  const {kind,id}=state.modal,r=findResource(id);
  if(!resourceAccess()||(kind!=='add'&&!r))return ['Resource unavailable',''];
  if(kind==='view')return [r.title,'<div class="resource-detail-meta">'+pill(r.category)+'<span class="small muted">'+e(resourceMeta(r))+'</span><span class="small muted">'+e(r.by)+' · '+e(shortDate(r.date))+'</span></div>'+(r.kind==='link'?'<p class="resource-url">'+e(r.url)+'</p>':r.text?'<pre class="resource-preview">'+e(r.text)+'</pre>':'<div class="filechip">'+i('file',true)+e(r.name)+'</div>')+'<div class="form-actions">'+btn('Close','closeModal')+btn(r.kind==='link'?'Open link':'Download','resourceAction:download:'+r.id,'primary',r.kind==='link'?'link':'download')+'</div>'];
  if(!isManager())return ['Resource unavailable',''];
  if(kind==='delete')return ['Remove resource?','<p>'+e(r.title)+' will be removed from this workspace.</p><div class="form-actions">'+btn('Cancel','resourceAction:edit:'+r.id)+btn('Remove','resourceAction:confirm:'+r.id,'danger')+'</div>'];
  const edit=kind==='edit',selected=edit?r.category:resourceNames.includes(state.resourceFilter)?state.resourceFilter:resourceNames[0];
  return [edit?'Edit resource':'Add resource','<form id="resource-form"><div class="form-field"><label for="resource-title">Name</label><input id="resource-title" required maxlength="100" value="'+e(r?.title||'')+'" placeholder="Resource name"></div><div class="form-field"><label for="resource-category">Category</label><select id="resource-category" class="field">'+resourceNames.map(n=>'<option '+(n===selected?'selected':'')+'>'+e(n)+'</option>').join('')+'</select></div>'+(edit?'<div class="filechip">'+i(r.kind==='link'?'link':'file',true)+e(r.kind==='link'?r.url:r.name)+'</div>':'<div class="form-field"><label for="resource-kind">Type</label><select id="resource-kind" class="field"><option value="file">File</option><option value="link">Link</option></select></div><div class="form-field" id="resource-file-field"><label class="upload upload-area" for="resource-file">'+i('upload')+'<strong>Choose file</strong><input id="resource-file" aria-label="Choose file" type="file" required><small>Max 1 MB · Local demo</small></label></div><div class="form-field" id="resource-link-field" hidden><label for="resource-url">URL</label><input type="url" id="resource-url" placeholder="https://…" disabled></div>')+'<p id="resource-error" role="alert" class="resource-error" hidden></p><div class="form-actions">'+(edit?btn('Remove','resourceAction:delete:'+r.id,'danger'):'')+btn('Cancel','closeModal')+'<button type="submit" class="btn primary">'+(edit?'Save changes':'Add resource')+'</button></div></form>']
}
function resourceAction(kind,id){
  if(!resourceAccess())return;
  const r=findResource(id);
  if(kind==='download'&&r){resourceDownload(r);return}
  if(kind==='confirm'&&r&&isManager()){
    try{saveResources(currentResources().filter(x=>x.id!==id));state.modal=null;render();toast('Resource removed')}catch(err){toast(err.message)}return
  }
  if(['add','edit','view','delete'].includes(kind))openResourceModal(kind,id)
}
async function submitResource(form){
  if(!resourceAccess()||!isManager()||state.modal?.type!=='resource')return;
  const scope=state.ws,modal=state.modal,old=findResource(modal.id),title=$('#resource-title').value.trim(),category=$('#resource-category').value,err=$('#resource-error');
  const showError=message=>{if(state.modal!==modal||!err.isConnected)return;err.hidden=false;err.textContent=message};
  if(!title||!resourceNames.includes(category)){showError('Enter a name and category.');return}
  const submit=form.querySelector('[type=submit]');submit.disabled=true;
  try{
    let record;
    if(modal.kind==='edit'&&old){record={...old,title,category}}
    else if(modal.kind==='add'){
      record={id:crypto.randomUUID(),title,category,date:new Date().toISOString(),by:ws().owner,kind:$('#resource-kind').value};
      if(record.kind==='link'){const url=resourceUrl($('#resource-url').value.trim());if(!url)throw new Error('Enter a valid HTTP or HTTPS link.');record.url=url}
      else{const file=$('#resource-file').files[0];if(!file||!file.size||file.size>resourceLimit)throw new Error('Choose a file up to 1 MB.');record.name=file.name;record.size=file.size;const bytes=new Uint8Array(await file.arrayBuffer());let binary='';for(let k=0;k<bytes.length;k+=16384)binary+=String.fromCharCode(...bytes.subarray(k,k+16384));record.base64=btoa(binary)}
    }else return;
    if(scope!==state.ws||state.modal!==modal||!resourceAccess()||!isManager())return;
    const list=currentResources();saveResources(modal.kind==='edit'?list.map(x=>x.id===record.id?record:x):[record,...list]);
    state.resourceFilter=record.category;state.query='';state.modal=null;render();toast(modal.kind==='edit'?'Resource updated':'Resource added')
  }catch(error){showError(error.message)}finally{if(submit.isConnected)submit.disabled=false}
}

function settings(){return head('Settings')+'<div class="panel pad" style="max-width:640px"><div class="row" id="settings-profile" style="justify-content:start">'+avatar(state.role==='teacher'?'Ms. Sopheak':'Dara Sok')+'<div><h2>'+e(state.role==='teacher'?'Ms. Sopheak':'Dara Sok')+'</h2><p class="small muted">'+e(state.role==='teacher'?'Teacher account':'Student account')+'</p></div></div><div class="section" id="settings-role"><h3>Preview role</h3><div class="actions" style="margin-top:14px">'+btn('Student view','role:student',state.role==='student'?'primary':'outline')+btn('Teacher view','role:teacher',state.role==='teacher'?'primary':'outline')+'</div></div><div class="section" id="settings-reset"><h3>Reset demo</h3><p class="small muted" style="margin-top:5px">Restore the original sample data.</p>'+btn('Reset sample data','reset','outline','history','style="margin-top:12px"')+'</div></div>'}
function modal(){if(!state.modal)return '';let {type,id}=state.modal,title='',body='';if(type==='resource'){[title,body]=resourceModalContent()}else if(type==='discussion'){[title,body]=discussionModalContent()}else if(type==='member'){[title,body]=memberModalContent()}else if(type==='task'){let t=task(id);title='Task details';body='<div class="context small muted">'+e(project(t.p).name)+'</div><h2 style="margin:9px 0">'+e(t.title)+'</h2><div class="actions">'+pill(t.priority)+'</div><p style="margin-top:15px">'+e(t.desc)+'</p><div class="form-field"><label>Start date</label><span>'+(t.start?fmt(t.start):'Not set')+'</span></div><div class="form-field"><label>Due date</label><span>'+fmt(t.due)+'</span></div><div class="form-field"><label>Status</label>'+taskSelect(t)+'</div><div class="task-members-preview"><div><h3>Assigned members</h3>'+memberAvatars(taskPeople(t.id))+'<span class="small muted">'+taskPeople(t.id).length+'</span></div>'+btn(isManager()?'Manage assignees':'View assignees','memberModal:taskPeople:'+t.id,'outline sm','users')+'</div><div class="form-actions">'+btn('Close','closeModal','outline')+(isManager()?btn('Open reviews','nav:reviews','primary','review'):btn('Open assignment','assignment:'+t.id,'primary','assignment'))+'</div>'}
else if(type==='join'){title='Join a workspace';body='<p>Use the code from your teacher.</p><form id="join-form"><div class="form-field"><label for="join-code">Workspace code</label><input id="join-code" required placeholder="e.g. WEB2026"></div><div class="form-actions">'+btn('Cancel','closeModal')+'<button class="btn primary" type="submit">Join workspace</button></div></form>'}
else if(type==='createWorkspace'||type==='createProject'||type==='createTask'){let name=type==='createWorkspace'?'workspace':type==='createProject'?'project':'task';title='Create '+name;body='<form id="create-form" data-type="'+type+'"><div class="form-field"><label for="create-title">'+name[0].toUpperCase()+name.slice(1)+' name</label><input id="create-title" required maxlength="100" placeholder="Enter a name"></div><div class="form-field"><label for="create-description">Description</label><textarea id="create-description" placeholder="Add a short description"></textarea></div>'+(type==='createTask'?'<div class="form-field"><label for="create-project">Project</label><select class="field" id="create-project" required>'+wp().map(p=>'<option value="'+p.id+'">'+e(p.name)+'</option>').join('')+'</select></div><div class="date-fields"><div class="form-field"><label id="create-start-label" for="create-start-trigger">Start date (optional)</label>'+datePicker('create-start','Start date')+'</div><div class="form-field"><label id="create-date-label" for="create-date-trigger">Due date (optional)</label>'+datePicker('create-date','Due date')+'</div></div>':'')+'<div class="form-actions">'+btn('Cancel','closeModal')+'<button class="btn primary" type="submit">Create '+name+'</button></div></form>'}
return '<div class="modal-overlay" data-act="backdrop"><section class="modal" role="dialog" aria-modal="true" aria-label="'+e(title)+'"><div class="row"><h2>'+e(title)+'</h2><button class="iconbtn" aria-label="Close dialog" data-act="closeModal">'+i('close')+'</button></div><div class="modal-body">'+body+'</div></section></div>'}
const isManager=()=>state.role==='teacher'&&(!ws()||ws().owner==='Ms. Sopheak');
function render(){const oldFeed=$('#discussion-feed');const feedKey=oldFeed?.dataset.feedKey;const feedScroll=oldFeed?.scrollTop||0;const wasAtBottom=oldFeed&&oldFeed.scrollHeight-oldFeed.scrollTop-oldFeed.clientHeight<24;dpId=null;saveMembership();saveDemo();if(authMode){$('#app').innerHTML=authView();document.title='Sthapna — Authentication';return}let page=state.page,w=ws();if(state.role==='student'&&w&&!roster(w.id).some(m=>m.id==='dara')){state.ws=null;state.modal=null;w=null;if(!['settings','notifications','calendar'].includes(page))page=state.page='workspaces'}if(!w&&!['workspaces','settings','notifications','calendar'].includes(page))page=state.page='workspaces';if(!isManager()&&['reviews','review'].includes(page))page=state.page='assignments';if(isManager()&&['assignments','assignment','submit'].includes(page))page=state.page='reviews';let content=page==='workspaces'?gallery():page==='overview'?dashboard():page==='projects'?projectPage():page==='tasks'?tasksPage():page==='assignments'?assignments():page==='assignment'?assignmentDetail():page==='submit'?submissionPage():page==='reviews'?reviews():page==='review'?reviewDetail():page==='members'?members():page==='settings'?settings():page==='notifications'?notificationsPage():page==='calendar'?calendarPage():page==='channels'?channels():resources();const context=sidebar();$('#app').innerHTML='<div class="app page-'+e(page)+' '+(!context?'no-context':'')+'">'+globalRail()+context+topbar()+'<main class="main" id="main">'+content+'</main><div class="mobile-backdrop '+(state.menu?'show':'')+'" data-act="menu"></div></div>'+modal();document.title='Sthapna — '+(page[0].toUpperCase()+page.slice(1));const feed=$('#discussion-feed');if(feed){if(feed.dataset.feedKey===feedKey)feed.scrollTop=wasAtBottom?feed.scrollHeight:feedScroll;else if(!feed.classList.contains('announcement-feed')&&!state.query.trim())feed.scrollTop=feed.scrollHeight;}}
function resetFilters(){state.query='';state.projectFilter='all';state.priority='all';state.deadline='all';state.sort='default'}
function navigate(page){state.pendingModule=null;state.contextPicker=false;state.contextAnchor=null;state.resourceFilter='all';replyTarget=null;if(page==='channels'&&state.ws)channelExpanded[state.ws]=true;if(page==='members'){state.memberRole='all';state.memberTab='Members'}if(page==='calendar'&&!state.calendarBack&&state.page!=='calendar'){state.calendarWorkspace='all'}state.calendarBack=false;state.page=page;state.menu=false;state.modal=null;state.detail=null;state.form=false;state.history=false;resetFilters();if(page==='workspaces')state.ws=null;if(page==='assignments')state.assignmentTab='Upcoming';if(page==='reviews')state.reviewTab='Awaiting review';render();window.scrollTo(0,0)}
function detail(type,id){state.page=type;state.detail=id;state.modal=null;state.form=false;state.history=false;render();window.scrollTo(0,0)}
let toastTimer;function toast(message){$('#toast').textContent=message;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3200)}
function act(action,el){let [cmd,a,...rest]=action.split(':'),b=rest.join(':');switch(cmd){
case 'discussion':discussionAction(a,rest[0]);break;
case 'memberModal':openMemberModal(a,rest[0],rest[1]);break;
case 'memberAction':memberAction(a,rest[0],rest[1]);break;
case 'nav':navigate(a);break;
case 'returnList':state.page=a;state.detail=null;state.form=false;state.history=false;state.menu=false;render();window.scrollTo(0,0);break;
case 'rail':{const wasOpen=state.menu,target=moduleForRole(a);if(workspaceModules.includes(target)&&!ws()){navigate('workspaces');break}navigate(target);if(wasOpen&&target!=='workspaces'){state.menu=true;render()}break}
case 'contextWorkspace':state.contextPicker=!state.contextPicker;render();break;
case 'switchContextWorkspace':{if(!allowedWorkspaces().some(w=>w.id===a))break;if(state.ws===a){state.contextPicker=false;state.menu=false;render();break}const target=currentModule();state.ws=a;navigate(moduleForRole(target));break}
case 'context':{const target=currentModule();if(['assignment','submit','review'].includes(state.page)){state.page=target;state.detail=null;state.form=false;state.history=false}state[a]=b;state.menu=false;render();break}
case 'contextCalendar':state.calendarView=a;state.calendarDate=state.calendarFocus;state.menu=false;render();break;
case 'contextAnchor':state.contextAnchor=a;state.menu=false;render();document.getElementById(a)?.scrollIntoView({block:'start',behavior:'smooth'});break;
case 'resourceAction':resourceAction(a,rest[0]);break;
case 'auth':openAuth(a);break;
case 'authRole':authRole=a;document.querySelectorAll('.auth-role button').forEach(x=>{const chosen=x.dataset.act==='authRole:'+a;x.classList.toggle('selected',chosen);x.setAttribute('aria-pressed',chosen)});break;
case 'togglePassword':{let p=$('#auth-password');let show=p.type==='password';p.type=show?'text':'password';el.setAttribute('aria-label',show?'Hide password':'Show password');break}
case 'enter':enterDemo(a);break;
case 'signout':state.menu=false;state.modal=null;authMode='login';authEmail='';authMessage='';render();window.scrollTo(0,0);break;
case 'calendarView':state.calendarView=a;state.calendarDate=state.calendarFocus;render();break;
case 'calendarToday':state.calendarDate=state.calendarFocus=todayKey;render();break;
case 'calendarMove':{let n=Number(a);state.calendarDate=state.calendarView==='month'?monthShift(state.calendarDate,n):addDays(state.calendarDate,n*(state.calendarView==='week'?7:30));state.calendarFocus=state.calendarDate;render();break}
case 'calendarDay':state.calendarFocus=a;if(state.calendarView==='month'&&a.slice(0,7)!==state.calendarDate.slice(0,7))state.calendarDate=a;render();document.querySelector('.cal-day-number[aria-pressed="true"]')?.focus();break;
case 'calendarTask':{let t=task(a),p=project(t?.p);if(!t||!p)break;state.ws=p.ws;resetFilters();state.assignmentTab=category(t);state.calendarBack=!isManager();if(isManager()){state.modal={type:'task',id:a};render()}else detail('assignment',a);break}
case 'role':if(state.role===a)break;{const target=currentModule();state.role=a;state.workspaceTab='All workspaces';state.notificationTab='All';state.notificationWorkspace='all';state.calendarWorkspace='all';state.calendarStatus='all';navigate(workspaceModules.includes(target)&&state.ws?moduleForRole(target):['notifications','calendar','settings'].includes(target)?target:'workspaces');}toast(a==='teacher'?'Teacher preview':'Student preview');break;
case 'notificationOpen':{let n=notificationList().find(x=>x.id===a);if(!n)break;notificationReadState.set(n.id,true);state.ws=n.ws;state.menu=false;resetFilters();state.calendarBack=false;if(n.target==='announcement'){channelSelection[n.ws]='announcements';navigate('channels');document.getElementById('post-'+n.targetId)?.scrollIntoView({block:'center'})}else if(n.target==='review'){const sub=submissions.find(s=>s.id===n.targetId);if(sub){state.reviewTab=reviewGroup(sub);detail('review',n.targetId)}}else if(n.target==='assignment'){const t=task(n.targetId);if(t){state.assignmentTab=category(t);detail('assignment',n.targetId)}}else{navigate('tasks');state.modal={type:'task',id:n.targetId};render()}break}
case 'notificationToggle':{let n=notificationList().find(x=>x.id===a);if(!n)break;notificationReadState.set(n.id,!isNotificationRead(n));render();break}
case 'notificationReadAll':notificationList().forEach(n=>notificationReadState.set(n.id,true));render();toast('All notifications marked as read');break;
case 'open':{if(!allowedWorkspaces().some(w=>w.id===a))break;state.ws=a;navigate('overview');break}
case 'menu':state.menu=!state.menu;render();break;
case 'tab':state[a]=b;render();break;
case 'view':state[a]=b;render();break;
case 'projectTasks':navigate('tasks');state.projectFilter=a;render();break;
case 'goAssignment':navigate('assignments');state.assignmentTab=a;render();break;
case 'goReview':navigate('reviews');state.reviewTab=a;render();break;
case 'overdueTasks':navigate('tasks');state.deadline='overdue';render();break;
case 'clear':resetFilters();render();break;
case 'assignment':state.calendarBack=false;detail('assignment',a);break;
case 'review':detail('review',a);break;
case 'task':state.modal={type:'task',id:a};render();break;
case 'modal':state.modal={type:a};render();setTimeout(()=>$('.modal input,.modal textarea,.modal button')?.focus(),0);break;
case 'closeModal':state.modal=null;render();break;
case 'backdrop':if(el.classList.contains('modal-overlay')){state.modal=null;render()}break;
case 'showSubmit':state.page='submit';state.form=false;render();window.scrollTo(0,0);$('#notes')?.focus();break;
case 'cancelSubmit':state.form=false;state.page='assignment';render();window.scrollTo(0,0);break;
case 'history':state.history=!state.history;render();break;
case 'download':{let name=action.slice('download:'.length);const file=demoFiles.get(name);if(!file){toast('Sample attachment — download is simulated in this design.');break}let url=URL.createObjectURL(file),link=document.createElement('a');link.href=url;link.download=file.name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);break}
case 'reset':resourceRecords={};try{localStorage.removeItem(resourceKey)}catch{}discussions={};channelSelection={};channelExpanded={};discussionDrafts={};replyTarget=null;saveDiscussion();membership={rosters:{},projects:{},tasks:{},invites:{},codes:{}};workspaces=structuredClone(seedWS);projects=structuredClone(seedP);tasks=structuredClone(seedT);submissions=structuredClone(seedS);demoFiles.clear();notificationReadState.clear();state.notificationTab='All';state.notificationWorkspace='all';state.ws=null;navigate('workspaces');toast('Sample data reset');break;
}}
const demoFiles=new Map();
document.addEventListener('click',ev=>{
  const picker=ev.target.closest('[data-dp]');
  if(picker){ev.preventDefault();handlePicker(picker.dataset.dp);return}
  if(dpId&&!ev.target.closest('.date-picker'))hidePicker();
  const el=ev.target.closest('[data-act]');
  if(el){if(el.classList.contains('modal-overlay')&&ev.target!==el)return;ev.preventDefault();act(el.dataset.act,el);return}
  // Whole-card/row pointer target. Native interactive controls retain their own behavior and keyboard access.
  if(ev.target.closest('button,a,input,select,textarea,label,summary,[contenteditable],[role="button"]'))return;
  const area=ev.target.closest('[data-area-act]');
  if(!area||window.getSelection()?.type==='Range')return;
  act(area.dataset.areaAct,area);
});
document.addEventListener('input',ev=>{let el=ev.target;if(el.id==='message'&&selectedChannel()){discussionDrafts[state.ws+':'+selectedChannel().id+':'+state.role]=el.value}if(el.dataset.field==='query'){state.query=el.value;let pos=el.selectionStart;render();let replacement=$('[data-field="query"]');replacement?.focus();replacement?.setSelectionRange(pos,pos)}});
document.addEventListener('change',ev=>{let el=ev.target;if(el.id==='resource-kind'){const link=el.value==='link';$('#resource-file-field').hidden=link;$('#resource-file').disabled=link;$('#resource-file').required=!link;$('#resource-link-field').hidden=!link;$('#resource-url').disabled=!link;$('#resource-url').required=link;return}if(el.dataset.dpChange&&dpId){let d=fromDateKey(dpMonth);if(el.dataset.dpChange==='month')d.setMonth(Number(el.value)-1);else d.setFullYear(Number(el.value));dpMonth=monthStart(localDateKey(d));dpFocus=dpMonth;const key=el.dataset.dpChange;renderPicker();$('#'+dpId+'-popup [data-dp-change="'+key+'"]')?.focus()}else if(el.dataset.field&&el.dataset.field!=='query'){state[el.dataset.field]=el.value;render()}else if(el.dataset.taskStatus){let t=task(el.dataset.taskStatus);t.status=el.value;render();toast('Task status updated')}else if(el.id==='files'){const summary=$('#file-summary');if(summary)summary.textContent=el.files.length?[...el.files].map(f=>f.name).join(', '):''}else if(el.id==='decision'){let feedback=$('#feedback');feedback.required=el.value==='Revision Required'}});
document.addEventListener('keydown',ev=>{if(ev.target.id==='message'&&ev.key==='Enter'&&!ev.shiftKey&&!ev.isComposing&&matchMedia('(pointer:fine)').matches){ev.preventDefault();if(ev.target.value.trim())ev.target.form?.requestSubmit();return}if(ev.key==='Escape'&&dpId){ev.preventDefault();hidePicker(true);return}if(dpId&&ev.target.classList.contains('dp-day')){let shifts={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7};if(Object.hasOwn(shifts,ev.key)){ev.preventDefault();let next=addDays(dpFocus,shifts[ev.key]);if(!dpMin()||next>=dpMin()){dpFocus=next;dpMonth=monthStart(next);renderPicker(true)}return}}if(ev.key==='Escape'&&state.modal){state.modal=null;render()}else if(ev.key==='Escape'&&state.menu){state.menu=false;render()}});
document.addEventListener('submit',ev=>{ev.preventDefault();let form=ev.target;if(form.id==='resource-form'){submitResource(form);return}if(form.id==='member-invite-form'||form.id==='member-assign-form'){submitMemberForm(form);return}if(form.id==='auth-form'){authEmail=$('#auth-email')?.value||authEmail;if(authMode==='forgot'){authMode='reset';authMessage='Demo reset link prepared. No email was sent.';render()}else if(authMode==='reset'){authMode='login';authMessage='Demo password reset completed.';render()}else if(authMode==='register'){enterDemo(authRole)}else{authMode='demo';render()}return}else if(form.id==='submit-form'){let t=task(state.detail);if(!t||latest(t)?.status==='Approved'||latest(t)?.status==='Submitted')return;let notes=$('#notes').value.trim(),files=[...$('#files').files],link=$('#link').value.trim();if(!notes&&!files.length&&!link){toast('Add a file, link or note before submitting.');return}if(link&&!/^https?:\/\//i.test(link)){toast('Enter an HTTP or HTTPS link.');return}if(files.length>5||files.some(f=>f.size>10*1024*1024)||files.reduce((n,f)=>n+f.size,0)>25*1024*1024){toast('Choose up to five files, 10 MB each and 25 MB total.');return}files.forEach(f=>demoFiles.set(f.name,f));submissions.push({id:crypto.randomUUID(),t:t.id,who:'Dara Sok',attempt:(latest(t)?.attempt||0)+1,status:'Submitted',at:new Date().toISOString(),notes,files:files.map(f=>f.name),links:link?[link]:[]});state.form=false;state.page='assignment';render();window.scrollTo(0,0);toast('Work submitted for review')}
else if(form.id==='channel-form'||form.id==='discussion-form'){submitDiscussion(form)}
else if(form.id==='review-form'){let s=submissions.find(s=>s.id===state.detail);if(!s||s.status!=='Submitted')return;let decision=$('#decision').value,feedback=$('#feedback').value.trim();if(decision==='Revision Required'&&!feedback){toast('Please explain what needs to be revised.');return}if(!decision)return;s.status=decision;s.feedback=feedback;s.reviewer='Ms. Sopheak';s.reviewedAt=new Date().toISOString();render();toast(decision==='Approved'?'Work approved':'Revision requested')}
else if(form.id==='join-form'){let code=$('#join-code').value.trim().toUpperCase();let w=workspaces.find(x=>inviteCode(x.id)===code);if(!w){toast('Invalid workspace code. Ask your teacher for a current code.');return}if(state.role==='student'&&!roster(w.id).some(m=>m.id==='dara'))membership.rosters[w.id].push('dara');state.ws=w.id;navigate('overview');toast('Workspace opened')}
else if(form.id==='create-form'){let type=form.dataset.type,title=$('#create-title').value.trim(),desc=$('#create-description').value.trim();if(!title)return;let id=crypto.randomUUID();if(type==='createWorkspace'){workspaces.push({id,name:title,code:initials(title),desc:desc||'New workspace',owner:'Ms. Sopheak',members:1,tile:'#e8e3fa',ink:'#6355bd',projects:0});state.ws=id;navigate('overview')}else if(type==='createProject'){projects.push({id,ws:state.ws,name:title,desc,code:initials(title),tile:'#e8e3fa',ink:'#6355bd',status:'Pending',members:1});navigate('projects')}else{let p=$('#create-project').value,due=$('#create-date').value,start=$('#create-start').value;if(start&&due&&due<start){toast('Due date cannot be before the start date.');return}if(!p){toast('Create a project first.');return}tasks.push({id,p,title,desc,start:start?fromDateKey(start).toISOString():null,due:due?new Date(due+'T00:00:00').toISOString():null,status:'Pending',priority:'Medium',requirements:[]});navigate('tasks')}toast('Created successfully')}
});
render();
