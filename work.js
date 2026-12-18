function openProject(){
 const project=document.getElementById(location.hash.slice(1));
 if(project?.matches('#list details')){project.open=true;project.scrollIntoView()}
}
openProject();window.addEventListener('hashchange',openProject);
