// S10. Produce data for the planner, never run a GitHub mutation in the state writer.
import {isSimon} from './decisions.mjs';

const query = `query Board($owner:String!, $name:String!, $project:Int!, $after:String) {
  organization(login:$owner) {
    projectV2(number:$project) {
      url closed viewerCanUpdate
      status:field(name:"Status"){ ... on ProjectV2SingleSelectField { options {name} } }
      priority:field(name:"Priority"){ ... on ProjectV2SingleSelectField { options {name} } }
    }
  }
  repository(owner:$owner,name:$name){
    nameWithOwner hasIssuesEnabled viewerPermission
    issues(first:25,after:$after,orderBy:{field:CREATED_AT,direction:ASC}){
      pageInfo {hasNextPage endCursor}
      nodes {
        number url title body state parent {url}
        labels(first:30){pageInfo {hasNextPage} nodes {name}}
        prs:closedByPullRequestsReferences(first:20,includeClosedPrs:true){
          pageInfo {hasNextPage} nodes {number url state headRefName}
        }
        projectItems(first:20,includeArchived:true){
          pageInfo {hasNextPage} nodes {
            project {url closed} isArchived
            status:fieldValueByName(name:"Status"){ ... on ProjectV2ItemFieldSingleSelectValue {name} }
            priority:fieldValueByName(name:"Priority"){ ... on ProjectV2ItemFieldSingleSelectValue {name} }
          }
        }
      }
    }
  }
}`;

function checkProject(project,url,refuse) {
  if (project?.url!==url || project.closed!==false || !project.viewerCanUpdate) refuse('Check project URL, access and open status');
  for(const [field,values] of [['status',['Backlog','Ready','In Progress','Done']],['priority',['P0','P1','P2']]]) {
    if(!values.every(value=>project[field]?.options?.some(o=>o.name===value))) refuse('Check project '+field+' choices');
  }
}

function collect(repository,project,ids,github,refuse) {
  const [owner,name]=repository.split('/');
  const variables={owner,name,project:project.number,after:null};
  const get=(route,options)=>{
    try { return github(route,options); } catch { refuse('Cannot read GitHub board. Check access and retry.'); }
  };
  if(!isSimon(get('user'))) refuse('Check Simon’s GitHub login');
  const found=new Map(), cursors=new Set();
  for(;;) {
    const result=get('graphql',{query,variables});
    const repo=result?.data?.repository;
    if(result?.errors?.length || repo?.nameWithOwner!==repository || !repo.hasIssuesEnabled ||
      !['ADMIN','MAINTAIN','WRITE'].includes(repo.viewerPermission)) refuse('Check repository and board access');
    checkProject(result.data.organization?.projectV2,project.url,refuse);
    const page=repo.issues;
    if(!Array.isArray(page?.nodes)) refuse('Incomplete board issue page');
    for(const issue of page.nodes) {
      if(typeof issue?.title!=='string') refuse('Incomplete board issue');
      const id=issue.title.split(/\s/,1)[0];
      if(!ids.has(id)) continue;
      if(found.has(id)) refuse('Duplicate board ID '+id);
      if(!Number.isSafeInteger(issue.number) || issue.number<1 || issue.url!=='https://github.com/'+repository+'/issues/'+issue.number ||
        !['OPEN','CLOSED'].includes(issue.state)) refuse('Unexpected board issue for '+id);
      for(const field of ['projectItems','labels','prs']){
        const values=issue[field];
        if(values?.pageInfo?.hasNextPage!==false || !Array.isArray(values.nodes) || values.nodes.some(v=>!v)) refuse('Incomplete board data for '+id);
      }
      found.set(id,issue);
    }
    if(page.pageInfo?.hasNextPage===false) return found;
    const cursor=page.pageInfo?.endCursor;
    if(!cursor || cursors.has(cursor)) refuse('Incomplete board pagination');
    cursors.add(cursor);
    variables.after=cursor;
  }
}

// Parse only the writer's deterministic S9 Markdown, never a private draft.
export function approvedBriefs(markdown,refuse) {
  const rows=markdown.trimEnd().split(/^## /m).slice(1).map(section=>{
    const [title,relation,...blocks]=section.trimEnd().split('\n\n');
    const id=title.split(' ')[0];
    const parent=relation==='Epic'?null:relation.slice('Parent issue: '.length);
    const [priority,status,gate,labels]=blocks[blocks.indexOf('### Planning')+1].split('\n').map(line=>line.split(': ')[1]);
    const deps=blocks[blocks.indexOf('### Dependencies')+1];
    const dependencies=deps==='None'?[]:deps.slice('Blocked by '.length).split(', ');
    if(!/^[A-Z]{2,8}-[0-9]{3,5}$/.test(id) || !/^(g|pl)\d{1,2}$/.test(gate) || dependencies.length>50 ||
      section.length+dependencies.length*12+180>65536) refuse('Board contract limits exceeded for '+id);
    return {title,id,parent,priority,status,gate,labels:labels.split(', '),dependencies,blocks};
  });
  if(!rows.length || new Set(rows.map(r=>r.gate)).size>20) refuse('Check board gates and backlog');
  return rows;
}

function renderedBody(row,parent,found) {
  const blocks=[...row.blocks];
  if(row.dependencies.length) blocks[blocks.indexOf('### Dependencies')+1]='Blocked by '+
    row.dependencies.map(id=>id+' #'+found.get(id).number).join(', ');
  const first=parent?'Parent issue: ['+row.parent+' #'+parent.number+']('+parent.url+')':'Epic';
  return [first,...blocks].join('\n\n');
}

const pending=id=>'Pending approved brief for '+id;
const normalized=issue=>issue.body.replaceAll('\r\n','\n').trimEnd();

function checkExisting(row,issue,found,project,refuse) {
  const {id,title,parent,dependencies}=row;
  if(issue.title!==title || typeof issue.body!=='string') refuse('Check board title and body for '+id);
  const items=issue.projectItems.nodes.filter(i=>i.project?.url===project.url);
  const item=items[0];
  if(items.length>1 || (item && (item.isArchived!==false || item.project.closed!==false))) refuse('Check board membership for '+id);
  if(issue.state==='OPEN' && ['In Progress','Done'].includes(item?.status?.name)) refuse('Check board work already started for '+id);
  if(issue.labels.nodes.some(({name})=>/^(epic$|P[0-2]$|type:|phase:)/i.test(name) && !row.labels.includes(name)))
    refuse('Conflicting board labels for '+id);
  if(issue.parent && issue.parent.url!==found.get(parent)?.url) refuse('Wrong board parent for '+id);
  if(normalized(issue)===pending(id) && issue.state==='OPEN') return;
  if((parent && !found.has(parent)) || dependencies.some(dep=>!found.has(dep)) ||
    normalized(issue)!==renderedBody(row,found.get(parent),found)) refuse('Check edited or closed board issue '+id);
}

function reconcile(row,issue,found,project,actions,refuse) {
  const {id,labels,status,priority}=row;
  const {number}=issue;
  const parent=row.parent?found.get(row.parent):null;
  const body=renderedBody(row,parent,found);
  const item=issue.projectItems.nodes.find(i=>i.project?.url===project.url);
  const actual=issue.labels.nodes.map(l=>l.name);
  const closed=issue.state==='CLOSED';
  const change=(kind,data={})=>{
    if(issue.prs.nodes.some(pr=>pr.state==='OPEN')) refuse('Check board work already started for '+id);
    if(closed) refuse('Do not change closed issue '+id);
    actions.push({kind,id,number,...data});
  };
  if(normalized(issue)!==body || labels.some(l=>!actual.includes(l))) change('brief',{body,labels});
  if(parent && !issue.parent) change('parent',{parent:parent.number});
  if(!item) change('add');
  else if(item.priority?.name!==priority || item.status?.name!==(closed?'Done':status)) change('fields',{priority,status});
  return {number,backlogId:id,title:issue.title,url:issue.url,state:issue.state.toLowerCase(),epic:!parent,
    parent:parent?.number??null,status:item?.status?.name,priority:item?.priority?.name,gate:row.gate.toUpperCase(),
    labels:actual,blockedBy:row.dependencies.map(id=>found.get(id).number),body,
    pullRequests:issue.prs.nodes.map(pr=>({number:pr.number,url:pr.url,state:pr.state.toLowerCase(),branch:pr.headRefName}))};
}

export function inspectBoard(plan,rows,number,github,now,refuse) {
  const repository=plan.repository.name,owner=repository.split('/')[0];
  if(!/^[1-9]\d{0,9}$/.test(number) || Number(number)>2147483647) refuse('Supply a positive project number');
  const project={owner,number:Number(number),url:'https://github.com/orgs/'+owner+'/projects/'+number};
  const found=collect(repository,project,new Set(rows.map(r=>r.id)),github,refuse);
  const actions=[];
  for(const row of rows){
    const {id,title,labels}=row;
    const issue=found.get(id);
    if(!issue) actions.push({kind:'create',id,title,labels,body:pending(id)});
    else checkExisting(row,issue,found,project,refuse);
  }
  // Numbers for all rows are needed before resolving forward references.
  if(actions.length) return {actions};
  const issues=rows.map(row=>reconcile(row,found.get(row.id),found,project,actions,refuse));
  const gates=[...new Set(rows.map(r=>r.gate))].map(gate=>({id:gate.toUpperCase(),name:gate.toUpperCase(),label:'phase:'+gate}));
  return {actions,board:{schemaVersion:1,planId:plan.id,madeAt:now.toISOString(),madeBy:'plan-backlog',repository,project,gates,issues}};
}
