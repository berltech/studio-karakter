import json
w=lambda s,a,d=.3: [[round(a+i*d,2),round(a+i*d+d*.9,2),x] for i,x in enumerate(s.split())]
U=lambda siapa,teks,a,b=None: dict(siapa=siapa,teks=teks,mulai=a,akhir=a+len(teks.split())*.3,kata=w(teks,a),bidikan=b)
A=lambda t,**k: dict(t=t,**k)
d=dict(mode='tapin',adegan=[
 dict(tempat='kulit',lama=4,kotak='Jerawat pergi, flek malah betah?!',tokoh=[dict(nama='flek',emosi='licik')],aksi=[A(0,tokoh='flek',gerak='muncul')],ucapan=[U('flek','Hehehe aku betah di sini!',.6,'dekat:flek')]),
 dict(tempat='kulit_terik',lama=4,tokoh=[dict(nama='matahari',posisi=-.6,emosi='senang'),dict(nama='flek',posisi=.6,depan=.6,emosi='senang')],aksi=[A(.3,benda='sinar'),A(.5,tokoh='flek',gerak='membesar')],ucapan=[U('narator','Kena matahari terus, makin gelap',.2,'semua')]),
 dict(tempat='kulit',lama=4,kotak='Pakai tiap pagi',tokoh=[dict(nama='sunscreen',posisi='kiri',emosi='bangga'),dict(nama='flek',posisi='kanan',emosi='takut')],aksi=[A(.1,tokoh='sunscreen',gerak='jatuh'),A(.7,benda='perisai',tokoh='sunscreen'),A(.8,tokoh='flek',gerak='kaget')],ucapan=[U('sunscreen','Tenang, ada aku di sini!',.6,'semua')]),
 dict(tempat='wastafel',lama=4,tokoh=[dict(nama='wash',emosi='senang'),dict(nama='toner',emosi='senang'),dict(nama='krim',emosi='senang')],aksi=[A(.2,benda='busa',tokoh='wash')],ucapan=[U('narator','Cuci muka, toner, lalu krim',.3,'semua')]),
 dict(tempat='kulit_cerah',lama=4,tokoh=[dict(nama='kulit',emosi='senang')],aksi=[A(.2,tokoh='kulit',gerak='girang'),A(.2,benda='kilau',tokoh='kulit')],ucapan=[U('kulit','Yeay, aku jadi lebih cerah!',.4,'sedang:kulit')]),
 dict(tempat='kulit_malam',lama=4,tokoh=[dict(nama='kuman',emosi='marah'),dict(nama='minyak',emosi='licik'),dict(nama='debu',emosi='lelah')],aksi=[],ucapan=[U('kuman','Malam ini kita pesta!',.4,'semua')])])
json.dump(d,open('data.json','w'))
