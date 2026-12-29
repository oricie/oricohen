# A street, lit by Cycles, for the game. Light is stored on the vertices (rgbe), so a street has no second set of pictures: any number of streets share the same materials.
#   street.bin: per material indexed triangles; street.json: materials, ranges, lamps, walls.
import bpy,bmesh,numpy as np,json,os,time
def bake(k,out,spp=48):
    t0=time.time();sc=k.sc;os.makedirs(out,exist_ok=True);L=[]
    for o in list(sc.objects):
        if o.type!='MESH' or o.hide_render:continue
        src=o.get('src');me=o.data=o.data.copy()
        if src:
            for s in me.materials:
                if s:s['prop']=src
            n=len(me.polygons)
            if n>1500:
                m=o.modifiers.new('d','DECIMATE');m.ratio=1500/n;dg=bpy.context.evaluated_depsgraph_get();o.data=bpy.data.meshes.new_from_object(o.evaluated_get(dg));o.modifiers.clear()
        else:
            b=bmesh.new();b.from_mesh(me);big=.24 if me.materials[0].name in('room','art:tatami','art:fusuma','art:tiles','wall','plaster','tin','rust','dark','post','grey','cedar','kerb','cream') else .5
            for q in(8,4,2,1):
                e=[e for e in b.edges if e.calc_length()>big*q]
                if e:bmesh.ops.subdivide_edges(b,edges=e,cuts=1,use_grid_fill=True)
            b.to_mesh(me);b.free()
        if me.uv_layers and me.uv_layers[0].name!='UV':me.uv_layers[0].name='UV'
        L.append(o)
    for o in sc.objects:o.select_set(False)
    for o in L:o.select_set(True)
    bpy.context.view_layer.objects.active=L[0];bpy.ops.object.join();o=bpy.context.object;bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);me=o.data
    bpy.ops.object.modifier_add(type='TRIANGULATE');bpy.ops.object.modifier_apply(modifier=o.modifiers[-1].name);me=o.data
    a=me.color_attributes.new('L','FLOAT_COLOR','CORNER');me.color_attributes.active_color=a;print('corners',len(me.loops),'prep',round(time.time()-t0),flush=True)
    sc.render.engine='CYCLES';c=sc.cycles;c.samples=spp;c.max_bounces=5;c.diffuse_bounces=4;c.glossy_bounces=1;c.transparent_max_bounces=8;c.sample_clamp_indirect=3;c.sample_clamp_direct=0;c.caustics_reflective=c.caustics_refractive=False;c.use_light_tree=True
    sc.render.bake.target='VERTEX_COLORS';bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},target='VERTEX_COLORS',margin=0);print('baked',round(time.time()-t0),flush=True)
    N=len(me.loops);col=np.empty(N*4,'f4');me.color_attributes['L'].data.foreach_get('color',col);col=np.clip(np.nan_to_num(col.reshape(N,4)[:,:3]),0,60)
    vi=np.empty(N,'i4');me.loops.foreach_get('vertex_index',vi);co=np.empty(len(me.vertices)*3,'f4');me.vertices.foreach_get('co',co);co=co.reshape(-1,3)[vi];nr=np.empty(N*3,'f4');me.corner_normals.foreach_get('vector',nr);nr=nr.reshape(-1,3);uv=np.empty(N*2,'f4');me.uv_layers['UV'].data.foreach_get('uv',uv);uv=uv.reshape(-1,2);mi=np.empty(len(me.polygons),'i4');me.polygons.foreach_get('material_index',mi)
    # the same point on faces that turn the same way gets one light: takes the grain out
    key=np.round(np.c_[co*400,nr*3]).astype('i4');_,inv=np.unique(key,axis=0,return_inverse=True);inv=inv.ravel();w=np.bincount(inv);col=np.c_[tuple(np.bincount(inv,col[:,i])/w for i in range(3))][inv]
    # what is left of the noise is spread over the neighbours on the same skin
    U=int(inv.max())+1;pt=np.zeros((U,3));pt[inv]=co;c1=np.zeros((U,3));c1[inv]=col;tr=inv.reshape(-1,3);E_=np.r_[tr[:,[0,1]],tr[:,[1,2]],tr[:,[2,0]]];E_=np.unique(np.sort(E_,1),axis=0);dl=np.linalg.norm(pt[E_[:,0]]-pt[E_[:,1]],axis=1);we=np.exp(-(dl/.13)**2)
    for _ in range(3):
        y=np.log(c1+.004);d_=y[E_[:,0]]-y[E_[:,1]];g_=we*np.exp(-(np.abs(d_).mean(1)/.55)**2);s_=c1.copy();n_=np.ones(U)
        for i in range(3):s_[:,i]+=np.bincount(E_[:,0],c1[E_[:,1],i]*g_,U)+np.bincount(E_[:,1],c1[E_[:,0],i]*g_,U)
        n_+=np.bincount(E_[:,0],g_,U)+np.bincount(E_[:,1],g_,U);c1=s_/n_[:,None]
    col=c1[inv].astype('f4')
    lo=co.min(0);sz=float((co.max(0)-lo).max());pq=np.round((co-lo)/sz*65535).astype('u2');nq=np.round(nr*127).astype('i1');uq=uv.astype('f2');m=col.max(1);e=np.where(m>1e-6,np.ceil(np.log2(np.maximum(m,1e-6))),-100);e=np.clip(e,-20,20);rgb=np.clip(np.round(col/(2.**e)[:,None]*255),0,255).astype('u1');lq=np.c_[rgb,(e+128).astype('u1')]
    row=np.zeros((N,20),'u1');row[:,0:6]=pq.view('u1').reshape(N,6);row[:,8:11]=nq.view('u1').reshape(N,3);row[:,12:16]=uq.view('u1').reshape(N,4);row[:,16:20]=lq
    fm=np.repeat(mi,3);cy=co[:,1].reshape(-1,3).mean(1);cut=getattr(k,'cuts',None);seg=np.repeat(np.clip((cy//6).astype(int),0,99) if cut is None else np.searchsorted(cut,cy),3);parts=[];V_=[];I_=[];nv=ni=0;names=[]
    for j,mt in enumerate(me.materials):
        nm='p:'+mt['prop'] if mt and 'prop' in mt else mt.name if mt else '';tag=nm.split('#')[1] if '#' in nm else None;nm=nm.split('#')[0]
        if tag:seg[fm==j]=int(tag)
        for s in np.unique(seg[fm==j]):
            r=row[(fm==j)&(seg==s)];u,ix=np.unique(r.view('V20').ravel(),return_inverse=True);V_.append(u.view('u1').reshape(-1,20));I_.append(ix.ravel().astype('u4'));parts.append(dict(m=nm,s=int(s),v0=nv,v=len(u),i0=ni,i=len(ix)));nv+=len(u);ni+=len(ix)
    v=np.concatenate(V_);i=np.concatenate(I_);open(out+'/street.bin','wb').write(v.tobytes()+i.tobytes())
    from kit import M
    json.dump(dict(name=k.name,nv=nv,ni=ni,lo=[float(x) for x in lo],size=sz,parts=parts,mats=M,lights=[dict(p=[round(x,3) for x in l['p']],c=l['c'],w=l['w'],r=l['r']) for l in k.lights],col=k.col,W=k.W,**({'cuts':k.cuts,'floor':k.floor} if cut else {})),open(out+'/street.json','w'));print('out',nv,ni//3,round(time.time()-t0),flush=True)
