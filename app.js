/**
 * Patrón MVP sin modal
 * Model = datos
 * View = DOM
 * Presenter = lógica
 */

/* ---------- Modelo ---------- */
class GameModel {
  constructor(storageKey='mvp_games_favs'){
    this.storageKey=storageKey;
    this.games=[
      {id:'g1',title:'Nebula Runner',platform:'PC',genre:'Acción',date:'2024-11-10',desc:'Runner espacial con ritmo frenético.',url:'#'},
      {id:'g2',title:'Elderquill',platform:'PS5',genre:'RPG',date:'2023-06-02',desc:'RPG narrativo con decisiones profundas.',url:'#'},
      {id:'g3',title:'Skybound Explorer',platform:'Switch',genre:'Aventura',date:'2022-09-30',desc:'Aventura entre islas flotantes.',url:'#'},
      {id:'g4',title:'MechForge',platform:'PC',genre:'Simulación',date:'2021-12-01',desc:'Construye y conduce mechs personalizables.',url:'#'},
      {id:'g5',title:'Voidfront',platform:'Xbox',genre:'Acción',date:'2024-03-14',desc:'Shooter táctico con énfasis en coberturas.',url:'#'},
      {id:'g6',title:'Chronicles of Ryll',platform:'PS5',genre:'RPG',date:'2020-08-20',desc:'RPG clásico con combates por turnos.',url:'#'}
    ];
    this.favorites=new Set(this._loadFavs());
  }
  getAllGames(){return this.games.slice();}
  getGameById(id){return this.games.find(g=>g.id===id)||null;}
  searchAndFilter({query='',platform='',genre=''}={}){
    const q=query.toLowerCase().trim();
    return this.games.filter(g=>{
      const mq=!q||g.title.toLowerCase().includes(q)||g.desc.toLowerCase().includes(q);
      const mp=!platform||g.platform===platform;
      const mg=!genre||g.genre===genre;
      return mq&&mp&&mg;
    });
  }
  toggleFavorite(id){
    this.favorites.has(id)?this.favorites.delete(id):this.favorites.add(id);
    this._saveFavs();
  }
  isFavorite(id){return this.favorites.has(id);}
  getFavorites(){return Array.from(this.favorites);}
  _loadFavs(){
    try{return JSON.parse(localStorage.getItem(this.storageKey))||[];}catch{return [];}
  }
  _saveFavs(){
    localStorage.setItem(this.storageKey,JSON.stringify([...this.favorites]));
  }
}

/* ---------- Vista ---------- */
class GameView{
  constructor(){
    this.el={
      gamesList:document.getElementById('gamesList'),
      itemCount:document.getElementById('itemCount'),
      searchInput:document.getElementById('searchInput'),
      platformFilter:document.getElementById('platformFilter'),
      genreFilter:document.getElementById('genreFilter'),
      emptyState:document.getElementById('emptyState'),
      resetFilters:document.getElementById('resetFilters'),
      showFavsBtn:document.getElementById('showFavsBtn'),
      showAllBtn:document.getElementById('showAllBtn'),
      catalogTitle:document.getElementById('catalogTitle')
    };
    this.handlers={};
  }
  bind(ev,fn){this.handlers[ev]=fn;}

  renderGames(games,isFavFn){
    const root=this.el.gamesList;
    root.innerHTML='';
    if(!games.length){
      this.el.emptyState.classList.remove('hidden');
      this.el.itemCount.textContent='0 juegos';
      return;
    }
    this.el.emptyState.classList.add('hidden');
    for(const g of games){
      const c=document.createElement('div');
      c.className='card';
      c.innerHTML=`
        <div class="cover">${g.title[0]}</div>
        <h4>${g.title}</h4>
        <div class="meta">
          <span>${g.platform}</span>
          <span>${g.genre}</span>
          <span>${g.date}</span>
        </div>
        <p class="muted">${g.desc}</p>
        <div class="actions">
          <button class="btn fav-btn" data-id="${g.id}">${isFavFn(g.id)?'★ Favorito':'☆ Guardar'}</button>
        </div>`;
      root.appendChild(c);
    }
    this.el.itemCount.textContent=`${games.length} ${games.length===1?'juego':'juegos'}`;
    this._attachFavButtons();
  }

  _attachFavButtons(){
    this.el.gamesList.querySelectorAll('.fav-btn').forEach(b=>{
      b.onclick=()=>this.handlers?.onToggleFav && this.handlers.onToggleFav(b.dataset.id);
    });
  }

  initDOMListeners(){
    this.el.searchInput.addEventListener('input',e=>this.handlers?.onSearch && this.handlers.onSearch(e.target.value));
    this.el.platformFilter.addEventListener('change',e=>this.handlers?.onFilterChange && this.handlers.onFilterChange({platform:e.target.value}));
    this.el.genreFilter.addEventListener('change',e=>this.handlers?.onFilterChange && this.handlers.onFilterChange({genre:e.target.value}));
    this.el.resetFilters.addEventListener('click',()=>{
      this.el.searchInput.value='';this.el.platformFilter.value='';this.el.genreFilter.value='';
      this.handlers?.onResetFilters && this.handlers.onResetFilters();
    });
    this.el.showFavsBtn.addEventListener('click',()=>this.handlers?.onShowFavorites && this.handlers.onShowFavorites());
    this.el.showAllBtn.addEventListener('click',()=>this.handlers?.onShowAll && this.handlers.onShowAll());
  }
}

/* ---------- Presenter ---------- */
class GamePresenter{
  constructor(model,view){
    this.model=model;this.view=view;
    this.state={query:'',platform:'',genre:'',showOnlyFavs:false};
    view.bind('onSearch',q=>this.handleSearch(q));
    view.bind('onFilterChange',f=>this.handleFilterChange(f));
    view.bind('onResetFilters',()=>this.reset());
    view.bind('onShowFavorites',()=>this.showFavs());
    view.bind('onShowAll',()=>this.showAll());
    view.bind('onToggleFav',id=>this.toggleFav(id));
    view.initDOMListeners();
    this.update();
  }
  update(){
    const {query,platform,genre,showOnlyFavs}=this.state;
    let games=this.model.searchAndFilter({query,platform,genre});
    if(showOnlyFavs){
      const favs=new Set(this.model.getFavorites());
      games=games.filter(g=>favs.has(g.id));
      this.view.el.catalogTitle.textContent='Favoritos';
    }else this.view.el.catalogTitle.textContent='Catálogo';
    this.view.renderGames(games,id=>this.model.isFavorite(id));
  }
  handleSearch(q){this.state.query=q;this.update();}
  handleFilterChange(f){Object.assign(this.state,f);this.update();}
  reset(){this.state={query:'',platform:'',genre:'',showOnlyFavs:false};this.update();}
  showFavs(){this.state.showOnlyFavs=true;this.update();}
  showAll(){this.state.showOnlyFavs=false;this.update();}
  toggleFav(id){this.model.toggleFavorite(id);this.update();}
}

/* ---------- Inicio ---------- */
document.addEventListener('DOMContentLoaded',()=>{
  const model=new GameModel();
  const view=new GameView();
  new GamePresenter(model,view);
});
