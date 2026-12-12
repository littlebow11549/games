// Video-only matte for Lanterns shot 9. Input plate 941x1672 and source 720x1280, RGB24, 181 frames.
#include <cstdio>
#include <cmath>
#include <algorithm>
using namespace std;
typedef unsigned char B;
B pix[1280][720][3],src[1672][941][3];
float plate[900][360][3],mask[960][340];
float sat(float a){return clamp(a,0.f,1.f);}
float fade(float min,float max,float x){float a=sat((x-min)/(max-min));return a*a*(3-2*a);}
float sample(float x,float y,int c){
 int i=x,j=y;float fx=x-i,fy=y-j;
 return (plate[j][i][c]*(1-fx)+plate[j][i+1][c]*fx)*(1-fy)+(plate[j+1][i][c]*(1-fx)+plate[j+1][i+1][c]*fx)*fy;
}
int main(){
 if(fread(src,1,sizeof src,fopen("plate.rgb","rb"))!=sizeof src)return 1;
 for(int j=0;j<900;j++)for(int i=0;i<360;i++)for(int c=0;c<3;c++){
  float x=(i+.5)*941./720-.5, y=(j+.5)*1672./1280-.5;
  float w=0,v=0;
  for(int b=max(0,int(y)-4);b<=y+4;b++)for(int a=max(0,int(x)-4);a<=x+4;a++){
   float k=expf(-((x-a)*(x-a)+(y-b)*(y-b))/4.f);
   v+=k*src[b][a][c];w+=k;
  }
  plate[j][i][c]=v/w;
 }
 for(int n=0;n<181;n++){
  if(fread(pix,1,sizeof pix,stdin)!=sizeof pix)return 2;
  float f=n/180.f;
  float edge=184-69*f-6*f*f;
  for(int y=0;y<950;y++)for(int x=0;x<310;x++){
   auto p=pix[y][x];
   float r=p[0],g=p[1],b=p[2];
   float mix=1;
   if(y>385){
    // Keep the cyan and violet light enveloping the animated foreground.
    float object=max(fade(18,63,b-g),fade(48,95,g));
    if(y>615) object=max(object,fade(53+14*fade(720,860,y),78+14*fade(720,860,y),r));
    if(y>650) object=max(object,fade(32,23,g));
    mix=1-object;
    if(y>615 && x<101-110*f+0.24f*(min(y,695)-645)-.40f*max(0,y-695))mix*=1-fade(620+65*f,662+55*f,y);
    if(y>754)mix*=1-fade(805+62*f+max(0.f,153-75*f-x)*.52,820+79*f+max(0.f,153-75*f-x)*.47,y);
   }
   if(y>=675 && x>edge-2 && y<787+65*f)mix=max(mix,fade(675,698,y)*fade(163,125,b));
   if(y>715 && x<136-92*f-.35*(y-715))mix=0;
   if(y>800+60*f)mix*=1-fade(836+59*f,842+62*f,y);
   mask[y][x]=mix;
  }
  for(int x=0;x<220;x++){
   for(int y=782+52*f;y<935;y++){
    if(pix[y][x][0]>173 && pix[y][x][1]>125){for(int j=y;j<940;j++)mask[j][x]=0;break;}
   }
  }
  for(int y=0;y<940;y++)for(int x=0;x<300;x++){
    auto p=pix[y][x];
    float v=650+(y-650)/(1+.232*f);
    float u=360+(x-360)/(1+(.23-.036*fade(230,140,v))*f);
    float soft=1-fade(390,460,v);
    float blend=1-fade(edge+4,max(edge+13,222-31*f)*soft+(edge+13)*(1-soft),x);
    if(blend==0) continue;
    float key=0;
    for(int dy=-1;dy<=1;dy++)for(int dx=-1;dx<=1;dx++)
      key+=mask[max(0,y+dy)][max(0,x+dx)]*(dx==0?2:1)*(dy==0?2:1)/16;
    blend*=soft+(1-soft)*key;
    if(blend<=0) continue;
    float dim=fade(314,650,v);
    for(int c=0;c<3;c++){
     float a=sample(u,v,c);
     a=(a*.93+7)*(1-.20*dim);
     float w=fade(662,696,v)*fade(edge-59,edge+4,x);
     a=a*(1-w)+w*((c==0?64:c==1?69:79)+fade(686,711,v)*(c==0?30:c==1?31:38));
     p[c]=clamp(int(round(p[c]+(a-p[c])*blend)),0,255);
    }
  }
  fwrite(pix,1,sizeof pix,stdout);
 }
}
