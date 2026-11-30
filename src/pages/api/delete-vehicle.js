import fs from 'fs';
import path from 'path';

export async function POST({ request }) {
  try {
    const { slug } = await request.json();

    if (!slug) {
      return new Response(JSON.stringify({ success: false, message: 'Thiếu mã định danh sản phẩm (slug).' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const categoriesDir = path.resolve(process.cwd(), 'src/data/categories');
    const files = fs.readdirSync(categoriesDir);
    let deleted = false;
    let targetVehicle = null;

    for (const file of files) {
      if (file.endsWith('.json')) {
        const filePath = path.join(categoriesDir, file);
        const vehicles = JSON.parse(fs.readFileSync(filePath, 'utf-8'));

        const index = vehicles.findIndex((v) => v.slug === slug);
        if (index !== -1) {
          targetVehicle = vehicles[index];
          vehicles.splice(index, 1);
          fs.writeFileSync(filePath, JSON.stringify(vehicles, null, 2), 'utf-8');
          deleted = true;
          break;
        }
      }
    }

    if (!deleted) {
      return new Response(JSON.stringify({ success: false, message: 'Không tìm thấy sản phẩm cần xóa.' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Tự động dọn dẹp các file hình ảnh nội bộ của sản phẩm trong thư mục public/images/
    if (targetVehicle && Array.isArray(targetVehicle.images)) {
      targetVehicle.images.forEach((imgPath) => {
        if (typeof imgPath === 'string' && imgPath.startsWith('/images/')) {
          const fullPath = path.resolve(process.cwd(), 'public', imgPath.replace(/^\//, ''));
          if (fs.existsSync(fullPath)) {
            try {
              fs.unlinkSync(fullPath);
            } catch (err) {
              console.error('Không thể xóa ảnh:', fullPath);
            }
          }
        }
      });
    }

    // Tự động ghi Redirect 301 vào public/_redirects để tránh lỗi 404 trên Google Search Console
    try {
      const publicDir = path.resolve(process.cwd(), 'public');
      if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true });

      const redirectsPath = path.join(publicDir, '_redirects');
      const targetUrl = targetVehicle?.subKey
        ? `/danh-muc/${targetVehicle.subKey}`
        : targetVehicle?.category
          ? `/danh-muc/${targetVehicle.category}`
          : '/san-pham';

      const fromPath = `/san-pham/${slug}`;
      const newRule = `${fromPath} ${targetUrl} 301`;

      let existingContent = fs.existsSync(redirectsPath)
        ? fs.readFileSync(redirectsPath, 'utf-8')
        : '';

      const alreadyExists = existingContent
        .split('\n')
        .some((line) => line.trim().startsWith(`${fromPath} `));

      if (!alreadyExists) {
        const prefix = existingContent.length > 0 && !existingContent.endsWith('\n') ? '\n' : '';
        fs.writeFileSync(redirectsPath, existingContent + prefix + newRule + '\n', 'utf-8');
      }
    } catch (redirectErr) {
      console.error('Không thể ghi Redirect 301:', redirectErr);
    }

    return new Response(JSON.stringify({ success: true, message: 'Đã xóa sản phẩm, dọn ảnh và tự động tạo Redirect 301 thành công!' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    return new Response(JSON.stringify({ success: false, message: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
