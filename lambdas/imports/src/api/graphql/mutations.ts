export const importDesign2 = /* GraphQL */ `
  mutation ImportDesign2($input: ImportDesign2Input!) {
    importDesign2(input: $input) {
      designDetails {
        designId
        version
        pageCount
        designName
        designType
        pageMap {
          pageId
          pageThumbnailFilePath
          name
          primary
        }
        pixelsPerUnit
        displayUnit
        pixelDensityUnit
        defaultPageRows
        defaultPageColumns
        defaultPageHeight
        defaultPageWidth
        defaultPageBleed
        defaultDisplayPageBleed
        defaultSectionHeight
        defaultSectionWidth
        editorType
        editorVersion
        payload
        customerBackgrounds
        customerFonts
        customerGraphics
        customerShapes
        designFonts
        designGraphics
        orgId
        createdAt
        updatedAt
        expirationTime
      }
      designPage {
        pageId
        pageThumbnailFilePath
        payload
        pageSections {
          section
          createdAt
          updatedAt
        }
      }
      createdAt
      updatedAt
    }
  }
`;
