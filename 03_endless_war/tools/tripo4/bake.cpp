// CPU UV projection. Two-sided closest normal ray, source mesh and UVs are never edited.
#include <embree4/rtcore.h>
#include <cmath>
#include <algorithm>
using namespace std;
struct V{
 float x,y,z;
 V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
 V operator*(float k)const{return {x*k,y*k,z*k};}
 float dot(V b)const{return x*b.x+y*b.y+z*b.z;}
 V cross(V b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
 V unit()const{return *this*(1/sqrtf(max(1e-20f,dot(*this))));}
};
using U=unsigned;
extern "C" void transfer(int n,V* p,V* hn,float* huv,int m,U* f,int count,V* v,V* norm,float *uv,U* faces,int size,float* pix){
 auto dev=rtcNewDevice("threads=3");auto scene=rtcNewScene(dev);auto g=rtcNewGeometry(dev,RTC_GEOMETRY_TYPE_TRIANGLE);
 rtcSetSharedGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,p,0,12,n);
 rtcSetSharedGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,f,0,12,m);
 rtcCommitGeometry(g);rtcAttachGeometry(scene,g);rtcReleaseGeometry(g);rtcCommitScene(scene);
 #pragma omp parallel for schedule(dynamic,16) num_threads(3)
 for(int tr=0;tr<count;tr++){
  int a=faces[3*tr],b=faces[3*tr+1],c=faces[3*tr+2];
  float x=uv[a*2]*size-.5f,y=uv[a*2+1]*size-.5f,bx=uv[b*2]*size-.5f,by=uv[b*2+1]*size-.5f,cx=uv[c*2]*size-.5f,cy=uv[c*2+1]*size-.5f;
  float det=(bx-x)*(cy-y)-(cx-x)*(by-y);if(fabs(det)<1e-8f)continue;
  V e=v[b]-v[a],h=v[c]-v[a],tx=(e*(cy-y)-h*(by-y))*(1/det),ty=(h*(bx-x)-e*(cx-x))*(1/det);
  for(int j=max(0,(int)ceil(min({y,by,cy})));j<=min(size-1,(int)max({y,by,cy}));j++)
  for(int i=max(0,(int)ceil(min({x,bx,cx})));i<=min(size-1,(int)max({x,bx,cx}));i++){
   float u=((i-x)*(cy-y)-(j-y)*(cx-x))/det,w=((j-y)*(bx-x)-(i-x)*(by-y))/det;
   if(u<0||w<0||u+w>1)continue;
   V org=v[a]+e*u+h*w,nn=(norm[a]*(1-u-w)+norm[b]*u+norm[c]*w).unit();
   RTCHit hit={};hit.geomID=RTC_INVALID_GEOMETRY_ID;
   float dist=.046;
   for(float sign:{1.f,-1.f}){
    V d=nn*sign;
    RTCRayHit q={};q.ray.org_x=org.x;q.ray.org_y=org.y;q.ray.org_z=org.z;
    q.ray.dir_x=d.x;q.ray.dir_y=d.y;q.ray.dir_z=d.z;q.ray.tfar=dist;q.ray.mask=~0u;
    q.hit.geomID=RTC_INVALID_GEOMETRY_ID;
    rtcIntersect1(scene,&q);
    if(q.hit.geomID!=RTC_INVALID_GEOMETRY_ID){dist=q.ray.tfar;hit=q.hit;}
   }
   if(hit.geomID==RTC_INVALID_GEOMETRY_ID)continue;
   auto z=f+3*hit.primID;float weights[]={1-hit.u-hit.v,hit.u,hit.v};
   float *r=pix+8*(j*size+i);
   V normal={};r[0]=r[1]=0;
   for(int t=0;t<3;t++){
    normal=normal+hn[z[t]]*weights[t];
    r[0]+=huv[2*z[t]]*weights[t];r[1]+=huv[2*z[t]+1]*weights[t];
   }
   V T=(tx-nn*tx.dot(nn)).unit(),B=nn.cross(T);if(B.dot(ty)<0)B=B*(-1);
   normal=normal.unit();
   r[2]=normal.dot(T);r[3]=normal.dot(B);r[4]=max(.2f,normal.dot(nn));r[5]=org.x;r[6]=org.y;r[7]=org.z;
  }
 }
 rtcReleaseScene(scene);rtcReleaseDevice(dev);
}
