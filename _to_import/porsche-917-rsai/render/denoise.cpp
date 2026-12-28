// Small edge-preserving pass for the 16-bit RGB Cycles output on builds without OIDN.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <vector>

// Clip isolated path-tracing fireflies before bilateral smoothing.
void defirefly(std::vector<uint16_t>& image, int width, int height) {
    const auto original = image;
    auto level = [](const uint16_t* pixel) {
        return (pixel[0] + pixel[1] * 2 + pixel[2]) >> 2;
    };
    for(int y=1;y<height-1;y++) for(int x=1;x<width-1;x++) {
        const int start = 3*(y*width+x);
        const auto center = original.data()+start;
        const int luma = level(center);
        int nearest = 65536, low=65536, high=0;
        float average[3]{};
        for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++) {
            if(!i && !j) continue;
            const auto n = center + 3*(j*width+i);
            const int v = level(n);
            nearest = std::min(nearest, std::abs(v-luma));
            low = std::min(low, v);
            high = std::max(high, v);
            for(int c=0;c<3;c++) average[c] += n[c]*0.125f;
        }
        if(nearest<1100 || (luma>=low && luma<=high)) continue;
        const float amount = std::clamp((nearest-1100.f)/(1750.f+0.60f*(high-low)),0.f,1.f);
        for(int c=0;c<3;c++) image[start+c]=uint16_t(center[c]+(average[c]-center[c])*amount);
    }
}

int main(int argc, char** argv) {
    if (argc!=3) return 2;
    const int width = std::atoi(argv[1]), height = std::atoi(argv[2]);
    if(width <= 0 || height <= 0) return 2;
    std::vector<uint16_t> input(width*height*3),output(input.size());
    if(std::fread(input.data(),2,input.size(),stdin)!=input.size()) return 3;
    defirefly(input, width, height);

    // Guide the spatial pass using local colour estimates. Frequencies that
    // repeat along a crease are much less likely to be sample variance.
    std::vector<float> guide(input.size());
    for(int y=0;y<height;y++) for(int x=0;x<width;x++){
        int k=3*(width*y+x);
        float sum[3]{}, total=0.f;
        for(int dy=-1;dy<=1;dy++) for(int dx=-1;dx<=1;dx++){
            if(x+dx<0 || x+dx>=width || y+dy<0 || y+dy>=height) continue;
            int q=k+3*(dy*width+dx);
            const float a=dy==0||dx==0?2.f:1.f;
            float d=0.f;
            for(int i=0;i<3;i++){
                float v=(float(input[k+i])-input[q+i])/16800.f;
                d+=v*v;
            }
            const float w=a/(1.f+d*d);
            for(int i=0;i<3;i++) sum[i]+=w*input[q+i];
            total+=w;
        }
        for(int i=0;i<3;i++) guide[k+i]=sum[i]/total;
    }
    for(int y=0;y<height;y++) for(int x=0;x<width;x++){
        const auto start=(y*width+x)*3;
        float sums[3]{},weight=0.0f;
        for(int j=-3;j<=3;j++) for(int i=-3;i<=3;i++){
            if(i*i+j*j>11 || x+i<0 || x+i>=width || y+j<0 || y+j>=height) continue;
            const int neighbor=start+3*(j*width+i);
            float dist=0.f;
            for(int c=0;c<3;c++){
                float delta=(guide[neighbor+c]-guide[start+c])/7860.f;
                float direct=(float(input[neighbor+c])-input[start+c])/17500.f;
                dist+=delta*delta+direct*direct;
            }
            const float w=std::exp(-0.166f*(i*i+j*j)-0.52f*dist);
            for(int c=0;c<3;c++) sums[c]+=w*input[neighbor+c];
            weight+=w;
        }
        // A mild contrast curve gives the enamel definition under the light bank.
        for(int c=0;c<3;c++){
            float v=(0.09f*input[start+c]+0.91f*sums[c]/weight)/65535.f;
            v=v*(1.f-.205f*(1.f-v));
            output[start+c]=std::clamp(int(v*65535.f+0.5f),0,65535);
        }
    }
    return std::fwrite(output.data(),2,output.size(),stdout)==output.size()?0:4;
}
