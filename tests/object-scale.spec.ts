import {expect,test} from "@playwright/test";

for (const width of [1440,390]) {
  test(`box cards use a shared physical width scale at ${width}px`, async ({page,request}) => {
    await page.setViewportSize({width,height:1000});
    const blueModel=await (await request.get("/models/bambu-tool-head.json")).json();
    const orangeModel=await (await request.get("/models/bambu-hotend-storage.json")).json();
    const expectedRatio=orangeModel.dimensionsMm[0]/blueModel.dimensionsMm[0];
    await page.goto("/");
    await page.getByRole("button",{name:"Playful Objects",exact:true}).click();
    const images=page.locator(".work-card img");
    await expect(images).toHaveCount(2);
    const measured=await images.evaluateAll(async elements => {
      const result:Record<string,{width:number;bottom:number;pixels:number}>={};
      for (const element of elements) {
        const image=element as HTMLImageElement;
        await image.decode();
        const orange=image.src.includes("hotend-storage");
        const canvas=document.createElement("canvas");
        canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
        const context=canvas.getContext("2d")!;context.drawImage(image,0,0);
        const data=context.getImageData(0,0,canvas.width,canvas.height).data;
        let min=Infinity,max=-Infinity,bottom=-Infinity,pixels=0;
        for (let i=0;i<data.length;i+=4) {
          const r=data[i],g=data[i+1],b=data[i+2];
          const casing=orange ? r>g+40&&g>b+15&&r>100 : b>r+40&&b>g+20&&b>70;
          if (!casing) continue;
          const index=i/4,x=index%canvas.width,y=Math.floor(index/canvas.width);
          min=Math.min(min,x);max=Math.max(max,x);bottom=Math.max(bottom,y);pixels++;
        }
        result[orange?"orange":"blue"]={width:(max-min+1)/canvas.width,bottom:bottom/canvas.height,pixels};
      }
      return result;
    });
    expect(measured.blue.pixels).toBeGreaterThan(100);
    expect(measured.orange.pixels).toBeGreaterThan(100);
    expect(Math.abs(measured.orange.width/measured.blue.width-expectedRatio)).toBeLessThan(.02);
    expect(Math.abs(measured.orange.bottom-measured.blue.bottom)).toBeLessThan(.025);
  });
}
