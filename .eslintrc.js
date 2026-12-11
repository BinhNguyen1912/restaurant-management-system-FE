module.exports = {
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 2020,
    sourceType: 'module',
  },
  plugins: ['@typescript-eslint', 'jsx-a11y', 'prettier'],
  extends: [
    'plugin:@typescript-eslint/recommended',
    'next/core-web-vitals',
    'plugin:prettier/recommended',
    'plugin:jsx-a11y/recommended',
  ],
  root: true,
  env: {
    browser: true,
    node: true,
    jest: true,
  },
  /*
   * `src/components/reui` là mã copy từ registry shadcn/REUI (xem `components.json`). Sửa tay vào
   * đó sẽ mất ở lần cập nhật sau, và mỗi tệp ở đó dài hàng nghìn dòng với cách viết riêng — không
   * phải chỗ để áp quy ước của dự án. Bỏ qua khỏi lint thay vì sửa.
   */
  ignorePatterns: ['.eslintrc.js', 'generated', '.prisma', 'src/components/reui'],
  rules: {
    'prettier/prettier': 'error',
    /*
     * Cho phép tiền tố `_` đánh dấu "cố ý không dùng": tham số bắt buộc theo chữ ký (callback,
     * interface implement, rest-omit `const { a: _a, ...rest }`). Không có quy ước này thì mỗi chỗ
     * phải thêm một dòng `eslint-disable`, và dòng disable sẽ nằm lại rất lâu sau khi lý do hết.
     */
    '@typescript-eslint/no-unused-vars': [
      'warn',
      {
        argsIgnorePattern: '^_',
        varsIgnorePattern: '^_',
        caughtErrorsIgnorePattern: '^_',
        destructuredArrayIgnorePattern: '^_',
      },
    ],
    '@typescript-eslint/no-explicit-any': 'off',
  },
};
