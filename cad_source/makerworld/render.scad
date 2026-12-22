
/* MakerWorld runs this file again for every plate, so nothing is worked out
   here. Each plate and the preview ask only for what they show. */
PLATE_LIMIT=f_plateLimit(SETTINGS,Make,PLATE_COUNT);

function rows(m)=[for(r=[0:1:3])[for(c=[0:1:3])m[r*4+c]]];
module along(axis){
  if(axis=="y")multmatrix([[1,0,0,0],[0,0,1,0],[0,1,0,0],[0,0,0,1]])children();
  else if(axis=="x")multmatrix([[0,0,1,0],[1,0,0,0],[0,1,0,0],[0,0,0,1]])children();
  else children();
}
module loft(a,b,z0,z1){
  n=len(a);area=[for(i=[0:1:n-1])a[i][0]*a[(i+1)%n][1]-a[(i+1)%n][0]*a[i][1]]*[for(i=[0:1:n-1])1];
  p=area<0?_rv(a):a;q=area<0?_rv(b):b;
  polyhedron([for(v=p)[v[0],v[1],z0],for(v=q)[v[0],v[1],z1]],
    concat([[for(i=[0:1:n-1])i]],[[for(i=[n-1:-1:0])i+n]],[for(i=[0:1:n-1])let(j=(i+1)%n)each[[i,j+n,j],[i,i+n,j+n]]]),convexity=12);
}
module solid(s){
  op=_g(s,"op");
  if(op=="box")translate(_g(s,"min"))cube(_g(s,"size"));
  else if(op=="prism"||op=="cylinder"||op=="curve_prism")along(_g(s,"axis"))translate([0,0,_g(s,"start")])linear_extrude(height=_g(s,"length"),convexity=12)polygon(op=="prism"?_g(s,"points"):f_curvePoints(s));
  else if(op=="loft")loft(_g(s,"points0"),_g(s,"points1"),_g(s,"z0"),_g(s,"z1"));
  else if(op=="transform")multmatrix(rows(_g(s,"matrix")))solid(_g(s,"base"));
  else if(op=="union"){if(len(_g(s,"items"))>0)union(){for(i=_g(s,"items"))solid(i);}}
  else if(op=="cut")difference(){solid(_g(s,"base"));for(i=_g(s,"items"))solid(i);}
  else if(op=="intersect")intersection_for(i=_g(s,"items"))solid(i);
}
function tint(group)=[Frame_color,Base_color,Cover_color,"#D9DDE3"][group];
module placed(item)multmatrix(rows(_g(item,"matrix")))solid(_g(item,"spec"));
module sheet(q)color(tint(_g(q,"group")))for(i=_g(q,"items"))placed(i);
module plate(n)if(n<=PLATE_LIMIT)sheet(f_plate(SETTINGS,Make,Part_spacing,PLATE_COUNT,n));

// The reason that a choice cannot be made, in lines of up to 44 letters.
function lines(s,i=0,line="",word="",out=[])=i>len(s)?concat(out,[line]):
  i==len(s)||s[i]==" "?(len(line)+len(word)>43?lines(s,i+1,word,"",concat(out,[line])):lines(s,i+1,line==""?word:str(line," ",word),"",out)):
  lines(s,i+1,line,str(word,s[i]),out);
module notice(message){
  echo(str("Frame Builder: ",message));
  rows=lines(message);
  color("#C0392B")for(i=[0:1:len(rows)-1])translate([0,-9*i,0])linear_extrude(1)text(rows[i],size=6,halign="center");
}
module mw_assembly_view(){
  result=f_build(SETTINGS,Make,Part_spacing,Separate_parts,PLATE_COUNT);
  view=_g(result,"view");sheets=_g(result,"plates");
  if(_g(result,"message")!="")notice(_g(result,"message"));
  // MakerWorld cannot zoom out far enough for a whole frame, so the preview is
  // drawn smaller. Print plates always keep their real size.
  else if(len(view)>0)scale(min(1,130/max(_g(SETTINGS,"w"),_g(SETTINGS,"h"))))for(i=view)color(tint(_g(i,"group")))placed(i);
  else for(n=[1:1:len(sheets)])translate([((n-1)%3)*(Bed_width+20),-floor((n-1)/3)*(Bed_depth+20),0])sheet(sheets[n-1]);
}
