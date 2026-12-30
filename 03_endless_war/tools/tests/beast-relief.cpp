// Offline only. Cast both directions on the verified EW-TRIPO-4 source body.
// g++ -O3 -shared -fPIC beast-relief.cpp -lembree4 -o /tmp/ew-relief.so
#include <embree4/rtcore.h>
#include <cmath>
#include <algorithm>
extern "C" void project(unsigned n, float *positions, unsigned m, unsigned *triangles,
                        unsigned count, float *centre, float *directions, float *result) {
  RTCDevice device=rtcNewDevice("threads=2");
  RTCScene scene=rtcNewScene(device);
  RTCGeometry geo=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_TRIANGLE);
  rtcSetSharedGeometryBuffer(geo,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,positions,0,12,n);
  rtcSetSharedGeometryBuffer(geo,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,triangles,0,12,m);
  rtcCommitGeometry(geo);rtcAttachGeometry(scene,geo);rtcReleaseGeometry(geo);rtcCommitScene(scene);
  for(unsigned i=0;i<count;i++) {
    float *d=&directions[i*3], *at=&centre[i*3];
    float limit=.012f;
    for(float side:{1.f,-1.f}) {
      RTCRayHit q={};
      q.ray.org_x=at[0];q.ray.org_y=at[1];q.ray.org_z=at[2];
      q.ray.dir_x=side*d[0];q.ray.dir_y=side*d[1];q.ray.dir_z=side*d[2];
      q.ray.tfar=limit;q.ray.mask=~0u;
      q.hit.geomID=RTC_INVALID_GEOMETRY_ID;
      rtcIntersect1(scene,&q);
      if(q.hit.geomID==RTC_INVALID_GEOMETRY_ID)continue;
      const float x=q.hit.Ng_x,y=q.hit.Ng_y,z=q.hit.Ng_z;
      // Ignore back walls of thin wings and grazing rays along another limb.
      if(d[0]*x+d[1]*y+d[2]*z<.23f*std::sqrt(x*x+y*y+z*z))continue;
      limit=q.ray.tfar;
      result[i]=side*limit;
    }
  }
  rtcReleaseScene(scene);rtcReleaseDevice(device);
}
